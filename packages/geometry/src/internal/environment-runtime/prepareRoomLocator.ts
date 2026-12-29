import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { measureRegionVolume } from "./measureRegionVolume";
import { prepareRegionContains } from "./prepareRegionContains";
import { prepareRegionParents } from "./prepareRegionParents";
import { regionAtPoint } from "./regionAtPoint";

interface IAcousticsSummary {
  readonly enclosed: boolean;
  readonly volumeCubicMeters: number;
  readonly surfaceSquareMeters: number;
  readonly faces: readonly (IRoomFace | IAutoMovieEnvironmentRoomFace)[];
  readonly openSides: readonly IRoomOpenSide[];
}

interface ILazyRegionEntry {
  readonly record: IEnvironmentRegionRecord;
  contains?: ReturnType<typeof prepareRegionContains>;
  summary: IAcousticsSummary | null;
  enclosedKnown: boolean;
  enclosedValue: boolean;
}

/**
 * Prepare room and enclosed-region spatial bounds and a BVH (`collisionIndex`) once
 * for repeated acoustic and point-containment queries across N probes (#8812 / #8835).
 *
 * Defers Gauss volume and surface-area integration per region until first demand:
 * - `at(point)` triggers zero volume integrations on misses and open-sided hits, and
 *   at most one integration per closed winning region across repeated `at`/`measure` calls.
 * - `measure(spaceId)` computes and caches one frozen summary per queried region.
 */
export function prepareRoomLocator(
  regions: readonly {
    readonly spaceId: string;
    readonly path: readonly [string, ...string[]];
    readonly inside?: readonly [string, ...string[]] | null;
    readonly bounds?: IAutoMovieWorldBounds;
    readonly faces: readonly (IRoomFace | IAutoMovieEnvironmentRoomFace)[];
    readonly openSides?: readonly IRoomOpenSide[];
    readonly frame?: IEnvironmentRegionRecord["frame"];
    readonly planOuter?: IEnvironmentRegionRecord["planOuter"];
    readonly planHoles?: IEnvironmentRegionRecord["planHoles"];
    readonly yRange?: IEnvironmentRegionRecord["yRange"];
  }[],
  onRegionPrepared?: (spaceId: string) => void,
): {
  readonly at: (
    point: IAutoMovieVector3,
  ) => { readonly spaceId: string; readonly enclosed: boolean } | null;
  readonly measure: (spaceId: string) => IAcousticsSummary | null;
} {
  const records: IEnvironmentRegionRecord[] = [];
  const bySpaceId = new Map<string, ILazyRegionEntry>();
  const byIndex: ILazyRegionEntry[] = [];

  for (let index = 0; index < regions.length; ++index) {
    const region = regions[index]!;
    onRegionPrepared?.(region.spaceId);
    const openSides: readonly IRoomOpenSide[] = region.openSides ?? [];
    const hasOpenSides: boolean = openSides.length > 0;
    let loaded: typeof region.faces | undefined;
    const faces = (): typeof region.faces => {
      loaded ??= region.faces;
      return loaded;
    };
    const record: IEnvironmentRegionRecord = {
      spaceId: region.spaceId,
      path: region.path,
      inside: region.inside ?? null,
      declarationIndex: index,
      bounds: region.bounds ?? facesBounds(faces()),
      frame: region.frame ?? environmentFrame(),
      get faces() { return faces(); },
      openSides,
      enclosed: false,
      volumeCubicMeters: 0,
      surfaceSquareMeters: 0,
      ...(region.planOuter ? { planOuter: region.planOuter } : {}),
      ...(region.planHoles ? { planHoles: region.planHoles } : {}),
      ...(region.yRange ? { yRange: region.yRange } : {}),
    };
    const entry: ILazyRegionEntry = {
      record,
      summary: null,
      enclosedKnown: hasOpenSides,
      enclosedValue: false,
    };
    records.push(record);
    byIndex.push(entry);
    bySpaceId.set(region.spaceId, entry);
  }

  const parents = prepareRegionParents(records);
  const contains = (record: IEnvironmentRegionRecord, point: IAutoMovieVector3): boolean => {
    const entry = byIndex[record.declarationIndex]!;
    entry.contains ??= prepareRegionContains(record);
    return entry.contains(point);
  };
  const spatial = records.length > 0 ? collisionIndex(records) : null;

  const ensureSummary = (entry: ILazyRegionEntry): IAcousticsSummary => {
    if (entry.summary !== null) return entry.summary;
    const hasOpenSides: boolean = entry.record.openSides.length > 0;
    const measured = measureRegionVolume(entry.record.faces, {
      skipVolume: hasOpenSides,
    });
    const enclosed: boolean = !hasOpenSides && measured.volumeCubicMeters > 0;
    entry.enclosedKnown = true;
    entry.enclosedValue = enclosed;
    entry.summary = Object.freeze({
      enclosed,
      volumeCubicMeters: enclosed ? measured.volumeCubicMeters : 0,
      surfaceSquareMeters: measured.surfaceSquareMeters,
      faces: entry.record.faces,
      openSides: entry.record.openSides,
    });
    return entry.summary;
  };

  return {
    at: (point) => {
      if (!spatial) return null;
      const scale: number = Math.max(
        1,
        Math.abs(point.x),
        Math.abs(point.y),
        Math.abs(point.z),
      );
      const eps: number = weldDistance(scale);
      const nearby: readonly IEnvironmentRegionRecord[] = spatial({
        min: { x: point.x - eps, y: point.y - eps, z: point.z - eps },
        max: { x: point.x + eps, y: point.y + eps, z: point.z + eps },
      });
      if (nearby.length === 0) return null;
      const hit: IEnvironmentRegionRecord | null = regionAtPoint(nearby, point, parents, contains);
      if (!hit) return null;
      const entry = byIndex[hit.declarationIndex]!;
      const enclosed: boolean = entry.enclosedKnown
        ? entry.enclosedValue
        : ensureSummary(entry).enclosed;
      return { spaceId: hit.spaceId, enclosed };
    },
    measure: (spaceId) => {
      const entry = bySpaceId.get(spaceId);
      if (!entry) return null;
      return ensureSummary(entry);
    },
  };
}

function facesBounds(faces: readonly IRoomFace[]): IAutoMovieWorldBounds {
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
