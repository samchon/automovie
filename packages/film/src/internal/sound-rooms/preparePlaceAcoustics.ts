import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
  AutoMovieGeometryTextDigest,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionAcousticResponse,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";

const { cross, length, subtract } = AutoMovieGeometryVector3;

/**
 * Standard furnished-room mean surface absorption fallback when a compiled room
 * face carries no material absorption table (matches Film's `meanFreeSeconds`
 * 0.2 Eyring reference).
 */
const DEFAULT_SURFACE_ABSORPTION: number = 0.2;
const MIN_ABSORPTION: number = 0.02;
const MAX_ABSORPTION: number = 0.99;

/** Per-band transmission profiles `[250 Hz, 1000 Hz, 4000 Hz]` (#8846). */
const SOLID_WALL_BANDS: readonly IAutoMovieProductionAcousticResponse.ITransmissionBand[] =
  Object.freeze([
    { hz: 250, gain: 0.22 },
    { hz: 1000, gain: 0.1 },
    { hz: 4000, gain: 0.03 },
  ]);

const CLOSED_DOOR_BANDS: readonly IAutoMovieProductionAcousticResponse.ITransmissionBand[] =
  Object.freeze([
    { hz: 250, gain: 0.42 },
    { hz: 1000, gain: 0.24 },
    { hz: 4000, gain: 0.1 },
  ]);

const OPEN_DOOR_BANDS: readonly IAutoMovieProductionAcousticResponse.ITransmissionBand[] =
  Object.freeze([
    { hz: 250, gain: 0.72 },
    { hz: 1000, gain: 0.65 },
    { hz: 4000, gain: 0.55 },
  ]);

interface IOpeningConnection {
  openArea: number;
  filledArea: number;
}

interface IPreparedPlaceRoom {
  readonly spaceId: string;
  readonly volumeCubicMeters: number;
  readonly surfaceSquareMeters: number;
  readonly reverberationTimeSeconds: number;
  readonly criticalDistanceSquared: number;
  readonly connections: ReadonlyMap<string | null, IOpeningConnection>;
}

/**
 * Prepare Geometry room acoustics and spatial containment once per compiled
 * environment so Film sound events take their room response directly from the
 * place (#8835 G5) and derive per-band cross-room / outdoor transmission from
 * actual wall openings (#8846 G6).
 */
export function preparePlaceAcoustics(
  environment: IAutoMovieCompiledEnvironment,
  readRoomFaces: (spaceId: string) => readonly IAutoMovieEnvironmentRoomFace[] | null,
  onRegionPrepared?: (spaceId: string) => void,
): preparePlaceAcoustics.IHandle | null {
  if (environment.spaces.length === 0) return null;

  const knownPaths: Map<string, readonly [string, ...string[]]> = new Map();
  for (const space of environment.spaces) {
    knownPaths.set(space.path.join("\0"), space.path);
  }

  const regions: AutoMovieGeometryEnvironment.IRoomRegionDescriptor[] = [];
  const rawFacesBySpace: Map<string, readonly IAutoMovieEnvironmentRoomFace[]> =
    new Map();
  for (const space of environment.spaces) {
    const faces: readonly IAutoMovieEnvironmentRoomFace[] | null =
      readRoomFaces(space.id);
    if (faces === null || faces.length === 0) continue;
    rawFacesBySpace.set(space.id, faces);
    let inside: readonly [string, ...string[]] | null = null;
    for (let depth: number = space.path.length - 1; depth >= 1; --depth) {
      const parentKey: string = space.path.slice(0, depth).join("\0");
      const parentPath: readonly [string, ...string[]] | undefined =
        knownPaths.get(parentKey);
      if (parentPath !== undefined) {
        inside = parentPath;
        break;
      }
    }
    regions.push({
      spaceId: space.id,
      path: space.path,
      inside,
      bounds: boundsOfFaces(faces),
      faces,
    });
  }
  if (regions.length === 0) return null;

  const locator: AutoMovieGeometryEnvironment.IRoomLocator =
    AutoMovieGeometryEnvironment.prepareRoomLocator(regions, onRegionPrepared);

  const rooms: Map<string, IPreparedPlaceRoom> = new Map();
  for (const region of regions) {
    const measured: AutoMovieGeometryEnvironment.IRoomAcousticsSummary | null =
      locator.measure(region.spaceId);
    if (
      measured === null ||
      !measured.enclosed ||
      measured.volumeCubicMeters <= 0 ||
      measured.surfaceSquareMeters <= 0
    ) {
      continue;
    }
    const rawFaces: readonly IAutoMovieEnvironmentRoomFace[] =
      rawFacesBySpace.get(region.spaceId) ?? measured.faces;
    const meanAbsorption: number = estimateMeanAbsorption(
      rawFaces,
      measured.surfaceSquareMeters,
    );
    const clamped: number = Math.min(
      MAX_ABSORPTION,
      Math.max(MIN_ABSORPTION, meanAbsorption),
    );
    const reverberationTimeSeconds: number =
      (-24 * Math.LN10 * measured.volumeCubicMeters) /
      (SPEED_OF_SOUND *
        measured.surfaceSquareMeters *
        AutoMovieGeometryMath.log(1 - clamped));
    const criticalDistanceSquared: number =
      (24 * Math.LN10 * measured.volumeCubicMeters) /
      (16 * Math.PI * SPEED_OF_SOUND * reverberationTimeSeconds);
    const connections: Map<string | null, IOpeningConnection> = new Map();
    for (const face of rawFaces) {
      for (const hole of face.holes) {
        const holeArea: number = areaOfPolygon(hole);
        if (holeArea <= 0) continue;
        const target: string | null = face.behind ?? null;
        const prev: IOpeningConnection = connections.get(target) ?? {
          openArea: 0,
          filledArea: 0,
        };
        prev.openArea += holeArea;
        connections.set(target, prev);
      }
      for (const opening of face.openings) {
        const openingArea: number = areaOfPolygon(opening.outline);
        const filledArea: number = Math.min(
          openingArea,
          opening.fill.reduce(
            (sum: number, item): number => sum + Math.max(0, item.area),
            0,
          ),
        );
        const openArea: number = Math.max(0, openingArea - filledArea);
        const target: string | null = opening.to;
        const prev: IOpeningConnection = connections.get(target) ?? {
          openArea: 0,
          filledArea: 0,
        };
        prev.openArea += openArea;
        prev.filledArea += filledArea;
        connections.set(target, prev);
      }
    }
    rooms.set(region.spaceId, {
      spaceId: region.spaceId,
      volumeCubicMeters: measured.volumeCubicMeters,
      surfaceSquareMeters: measured.surfaceSquareMeters,
      reverberationTimeSeconds,
      criticalDistanceSquared,
      connections,
    });
  }
  if (rooms.size === 0) return null;

  const revision: string = AutoMovieGeometryTextDigest.sha256(
    `place-eyring-v2|${environment.key}|${[...rooms.keys()].join(",")}`,
  );

  function transmissionBetween(
    sourceRoom: IPreparedPlaceRoom | undefined,
    listenerRoom: IPreparedPlaceRoom | undefined,
  ): {
    readonly gain: number;
    readonly bands: readonly IAutoMovieProductionAcousticResponse.ITransmissionBand[];
  } {
    let openArea: number = 0;
    let filledArea: number = 0;
    if (sourceRoom !== undefined && listenerRoom !== undefined) {
      const a = sourceRoom.connections.get(listenerRoom.spaceId);
      const b = listenerRoom.connections.get(sourceRoom.spaceId);
      openArea = Math.max(a?.openArea ?? 0, b?.openArea ?? 0);
      filledArea = Math.max(a?.filledArea ?? 0, b?.filledArea ?? 0);
    } else if (sourceRoom !== undefined) {
      const out = sourceRoom.connections.get(null);
      openArea = out?.openArea ?? 0;
      filledArea = out?.filledArea ?? 0;
    } else if (listenerRoom !== undefined) {
      const out = listenerRoom.connections.get(null);
      openArea = out?.openArea ?? 0;
      filledArea = out?.filledArea ?? 0;
    }

    if (openArea > 0) {
      // Scale smoothly between closed/cracked opening and full open doorway (2 m² reference).
      const openness: number = Math.min(1, Math.max(0.15, openArea / 2));
      const bands: IAutoMovieProductionAcousticResponse.ITransmissionBand[] =
        OPEN_DOOR_BANDS.map((openBand, idx) => {
          const baseBand = CLOSED_DOOR_BANDS[idx]!;
          const gain: number =
            baseBand.gain + (openBand.gain - baseBand.gain) * openness;
          return { hz: openBand.hz, gain };
        });
      return { gain: bands[1]!.gain, bands };
    }
    if (filledArea > 0) {
      return { gain: CLOSED_DOOR_BANDS[1]!.gain, bands: CLOSED_DOOR_BANDS };
    }
    return { gain: SOLID_WALL_BANDS[1]!.gain, bands: SOLID_WALL_BANDS };
  }

  return {
    get roomCount(): number {
      return rooms.size;
    },
    resolve(
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
      distanceMeters: number,
      referenceMeters: number = 1,
    ): IAutoMovieProductionAcousticResponse {
      const sourceHit = locator.at(emitter);
      const listenerHit = locator.at(listener);
      const sourceRoom: IPreparedPlaceRoom | undefined =
        sourceHit !== null && sourceHit.enclosed
          ? rooms.get(sourceHit.spaceId)
          : undefined;
      const listenerRoom: IPreparedPlaceRoom | undefined =
        listenerHit !== null && listenerHit.enclosed
          ? rooms.get(listenerHit.spaceId)
          : undefined;

      if (sourceRoom === undefined && listenerRoom === undefined) {
        return {
          success: true,
          value: {
            type: "available",
            path: "outdoor",
            profile: "place-eyring-v1",
            inputRevision: revision,
            reverberationTimeSeconds: null,
            directToDiffuseRatio: null,
            transmissionGain: null,
          },
        };
      }

      if (
        sourceRoom !== undefined &&
        listenerRoom !== undefined &&
        sourceRoom.spaceId === listenerRoom.spaceId
      ) {
        const effectiveDistance: number = Math.max(
          distanceMeters,
          referenceMeters > 0 ? referenceMeters : 1,
          1e-3,
        );
        const directToDiffuseRatio: number =
          sourceRoom.criticalDistanceSquared /
          (effectiveDistance * effectiveDistance);
        return {
          success: true,
          value: {
            type: "available",
            path: "same-room",
            profile: "place-eyring-v1",
            inputRevision: revision,
            reverberationTimeSeconds: sourceRoom.reverberationTimeSeconds,
            directToDiffuseRatio,
            transmissionGain: null,
            room: {
              volumeCubicMeters: sourceRoom.volumeCubicMeters,
              surfaceSquareMeters: sourceRoom.surfaceSquareMeters,
            },
          },
        };
      }

      const transmitted = transmissionBetween(sourceRoom, listenerRoom);
      return {
        success: true,
        value: {
          type: "available",
          path: "different-room",
          profile: "place-eyring-v1",
          inputRevision: revision,
          reverberationTimeSeconds: null,
          directToDiffuseRatio: null,
          transmissionGain: transmitted.gain,
          transmissionBands: transmitted.bands,
        },
      };
    },
  };
}

function areaOfPolygon(outline: readonly IAutoMovieVector3[]): number {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let i: number = 2; i < outline.length; ++i) {
    const turn: IAutoMovieVector3 = cross(
      subtract(outline[i - 1]!, outline[0]!),
      subtract(outline[i]!, outline[0]!),
    );
    x += turn.x;
    y += turn.y;
    z += turn.z;
  }
  return length({ x, y, z }) / 2;
}

function estimateMeanAbsorption(
  faces: readonly IAutoMovieEnvironmentRoomFace[],
  totalSurfaceSquareMeters: number,
): number {
  let openArea: number = 0;
  for (const face of faces) {
    for (const hole of face.holes) {
      openArea += areaOfPolygon(hole);
    }
    for (const opening of face.openings) {
      const openingArea: number = areaOfPolygon(opening.outline);
      const filledArea: number = opening.fill.reduce(
        (sum: number, item): number => sum + item.area,
        0,
      );
      if (openingArea > filledArea) {
        openArea += openingArea - filledArea;
      }
    }
  }
  const boundedOpen: number = Math.min(openArea, totalSurfaceSquareMeters);
  const solidArea: number = totalSurfaceSquareMeters - boundedOpen;
  return (
    (solidArea * DEFAULT_SURFACE_ABSORPTION + boundedOpen) /
    totalSurfaceSquareMeters
  );
}

function boundsOfFaces(
  faces: readonly IAutoMovieEnvironmentRoomFace[],
): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const face of faces) {
    for (const p of face.outline) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  if (minX === Infinity) {
    return { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

export namespace preparePlaceAcoustics {
  /** Prepared place-acoustic room locator for one compiled environment. */
  export interface IHandle {
    readonly roomCount: number;
    resolve(
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
      distanceMeters: number,
      referenceMeters?: number,
    ): IAutoMovieProductionAcousticResponse;
  }
}
