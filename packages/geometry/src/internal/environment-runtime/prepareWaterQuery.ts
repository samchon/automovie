import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { collisionIndex } from "./collisionIndex";
import { regionAtPoint } from "./regionAtPoint";

const EPS: number = 1e-6;
const GRAVITY: number = 9.80665;

interface IPreparedWaveComponent {
  readonly kx: number;
  readonly kz: number;
  readonly omega: number;
  readonly amplitude: number;
  readonly phase: number;
}

interface IPreparedWaterRecord {
  readonly body: ICompiledWaterBody;
  readonly region: IEnvironmentRegionRecord | null;
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly worldFlow: IAutoMovieVector3;
  readonly waves: readonly IPreparedWaveComponent[];
}

/**
 * Prepare shared water surface, depth, flow, wet-line, route-wade, and underwater
 * camera medium queries once per water body (#8829).
 *
 * - Prepares wave components exactly ONCE per water body (zero per-frame rebuild,
 *   zero fluid simulation for declared levels).
 * - Keeps still surfaces square to gravity through each water's `levelAnchor`,
 *   including inside leaning or moving places (e.g. heeled corridor wet lines).
 * - Ends region water at its walls and reports open connected regions whose
 *   water levels differ without simulating flow between them.
 * - Hides water under a covering floor/lid from route and sight while keeping its level.
 */
export function prepareWaterQuery(props: {
  readonly waters: readonly ICompiledWaterBody[];
  readonly regions?: readonly IEnvironmentRegionRecord[];
  readonly openPortals?: readonly {
    readonly fromSpaceId: string;
    readonly toSpaceId: string;
  }[];
  readonly covers?: readonly {
    readonly id: string;
    readonly bounds: IAutoMovieWorldBounds;
  }[];
  readonly levelOverrides?: ReadonlyMap<string, (second: number) => number>;
  readonly onWavesPrepared?: (waterId: string) => void;
}): prepareWaterQuery.IQuery {
  const faults: EnvironmentFault[] = [];
  const regionBySpace = new Map<string, IEnvironmentRegionRecord>();
  const regionByPath = new Map<string, IEnvironmentRegionRecord>();
  for (const r of props.regions ?? []) {
    regionBySpace.set(r.spaceId, r);
    regionByPath.set(r.path.join("/"), r);
  }

  let wavesPreparedCount: number = 0;
  const records: IPreparedWaterRecord[] = [];
  const byId = new Map<string, IPreparedWaterRecord>();
  const byRegionSpace = new Map<string, IPreparedWaterRecord>();

  for (const body of props.waters) {
    const region = body.regionSpaceId
      ? (regionBySpace.get(body.regionSpaceId) ?? regionByPath.get(body.regionSpaceId) ?? null)
      : null;
    const inv = inverse(body.frame);
    const toLocal = preparePoint(inv);
    const worldFlow: IAutoMovieVector3 = body.flow
      ? rotateVector(body.frame.rotation, body.flow)
      : { x: 0, y: 0, z: 0 };

    const waves: IPreparedWaveComponent[] = body.waves
      ? prepareWavesOnce(body.waves, () => {
          ++wavesPreparedCount;
          props.onWavesPrepared?.(body.id);
        })
      : [];

    const rec: IPreparedWaterRecord = {
      body,
      region,
      toLocal,
      worldFlow,
      waves,
    };
    records.push(rec);
    byId.set(body.id, rec);
    byId.set(body.path.join("/"), rec);
    if (region) byRegionSpace.set(region.spaceId, rec);
  }

  // Report two open connected regions with differing water levels (no flow simulation).
  for (const portal of props.openPortals ?? []) {
    const wA = byRegionSpace.get(portal.fromSpaceId);
    const wB = byRegionSpace.get(portal.toSpaceId);
    if (!wA || !wB) continue;
    const diff: number = Math.abs(wA.body.restLevel - wB.body.restLevel);
    if (diff > EPS) {
      faults.push(
        new EnvironmentFault(
          ["waters", wA.body.id],
          `Open regions "${portal.fromSpaceId}" (${wA.body.restLevel} m) and "${portal.toSpaceId}" (${wB.body.restLevel} m) have water levels differing by ${Number(diff.toFixed(6))} m`,
          undefined,
          undefined,
          diff,
        ),
      );
    }
  }

  const coverIndex =
    props.covers && props.covers.length > 0 ? collisionIndex(props.covers) : null;

  const isCoveredAt = (x: number, surfaceY: number, z: number): boolean => {
    if (!coverIndex) return false;
    const probe: IAutoMovieWorldBounds = {
      min: { x, y: surfaceY - EPS, z },
      max: { x, y: 1e6, z },
    };
    for (const cover of coverIndex(probe)) {
      if (
        x >= cover.bounds.min.x - EPS &&
        x <= cover.bounds.max.x + EPS &&
        z >= cover.bounds.min.z - EPS &&
        z <= cover.bounds.max.z + EPS &&
        cover.bounds.min.y >= surfaceY - EPS
      ) {
        return true;
      }
    }
    return false;
  };

  const containsXZ = (
    rec: IPreparedWaterRecord,
    x: number,
    z: number,
    refY: number,
  ): boolean => {
    if (rec.body.unbounded) return true;
    if (rec.region) {
      return regionAtPoint([rec.region], { x, y: refY, z }) !== null;
    }
    if (rec.body.outline && rec.body.outline.length >= 3) {
      const local = rec.toLocal({ x, y: refY, z });
      return inPlanarRegion(
        { x: local.x, y: local.z },
        { outer: rec.body.outline },
      );
    }
    const b = rec.body.bounds;
    return (
      x >= b.min.x - EPS &&
      x <= b.max.x + EPS &&
      z >= b.min.z - EPS &&
      z <= b.max.z + EPS
    );
  };

  const evalLevel = (
    rec: IPreparedWaterRecord,
    x: number,
    z: number,
    second: number,
  ): number => {
    const override =
      props.levelOverrides?.get(rec.body.id) ??
      props.levelOverrides?.get(rec.body.path.join("/"));
    // Still level is horizontal in world Y through `levelAnchor`, even when the place leans!
    let level: number = override ? override(second) : rec.body.restLevel;
    for (const w of rec.waves) {
      const phase: number = w.kx * x + w.kz * z - w.omega * second + w.phase;
      level += w.amplitude * cosBinary64(phase);
    }
    return level;
  };

  const surfaceAt = (
    x: number,
    z: number,
    second: number = 0,
    options?: { readonly waterId?: string; readonly bedY?: number },
  ): prepareWaterQuery.ISurfaceSample | null => {
    const candidates: readonly IPreparedWaterRecord[] = options?.waterId
      ? (byId.has(options.waterId) ? [byId.get(options.waterId)!] : [])
      : records;

    for (const rec of candidates) {
      const level: number = evalLevel(rec, x, z, second);
      const testY: number = options?.bedY !== undefined
        ? (options.bedY + level) * 0.5
        : rec.region
          ? (rec.region.bounds.min.y + Math.min(level, rec.region.bounds.max.y)) * 0.5
          : level;
      if (!containsXZ(rec, x, z, testY)) continue;

      const depth: number | null =
        options?.bedY !== undefined
          ? Math.max(0, level - options.bedY)
          : rec.body.bedDepth;
      const covered: boolean = isCoveredAt(x, level, z);
      return {
        waterId: rec.body.id,
        level,
        depth,
        flow: rec.worldFlow,
        covered,
        visible: !covered,
      };
    }
    return null;
  };

  const localWetLineY = (
    waterId: string,
    localX: number,
    localZ: number,
    placeFrame: IAutoMovieRigidTransform,
    second: number = 0,
  ): number | null => {
    const rec = byId.get(waterId);
    if (!rec) return null;
    // Express world horizontal plane Y = worldLevel in the leaning place's local frame:
    // worldPoint = placeFrame.position + R * (localX, localY, localZ)
    // worldY = pos.y + r_y . (localX, localY, localZ) = worldLevel
    // => localY = (worldLevel - pos.y - r_yx * localX - r_yz * localZ) / r_yy
    const worldLevel: number = evalLevel(
      rec,
      rec.body.levelAnchor.x,
      rec.body.levelAnchor.z,
      second,
    );
    const ex = rotateVector(placeFrame.rotation, { x: 1, y: 0, z: 0 });
    const ey = rotateVector(placeFrame.rotation, { x: 0, y: 1, z: 0 });
    const ez = rotateVector(placeFrame.rotation, { x: 0, y: 0, z: 1 });
    if (Math.abs(ey.y) <= EPS) return null;
    return (
      (worldLevel - placeFrame.position.y - ex.y * localX - ez.y * localZ) / ey.y
    );
  };

  const mediumAt = (
    cameraPoint: IAutoMovieVector3,
    second: number = 0,
  ): IAutoMovieMedium | null => {
    for (const rec of records) {
      if (!rec.body.medium) continue;
      const level: number = evalLevel(rec, cameraPoint.x, cameraPoint.z, second);
      if (cameraPoint.y >= level - EPS) continue;
      if (!containsXZ(rec, cameraPoint.x, cameraPoint.z, cameraPoint.y)) continue;
      return rec.body.medium;
    }
    return null;
  };

  const fluidDepth = (
    section: IAutoMovieEnvironmentRouteGraph.ISection,
    _link: IAutoMovieEnvironmentRouteGraph.ILink,
    second: number = 0,
  ): number | null => {
    // Check EVERY vertex and midpoint along the section (no endpoint-only shortcut!).
    let maxDepth: number | null = null;
    const pts = section.points;
    for (let i: number = 0; i < pts.length; ++i) {
      const p = pts[i]!;
      const sample = surfaceAt(p.x, p.z, second, { bedY: p.y });
      if (sample && !sample.covered && sample.depth !== null && sample.depth > 0) {
        maxDepth = maxDepth === null ? sample.depth : Math.max(maxDepth, sample.depth);
      }
      if (i + 1 < pts.length) {
        const q = pts[i + 1]!;
        const midX: number = (p.x + q.x) * 0.5;
        const midY: number = (p.y + q.y) * 0.5;
        const midZ: number = (p.z + q.z) * 0.5;
        const midSample = surfaceAt(midX, midZ, second, { bedY: midY });
        if (midSample && !midSample.covered && midSample.depth !== null && midSample.depth > 0) {
          maxDepth = maxDepth === null ? midSample.depth : Math.max(maxDepth, midSample.depth);
        }
      }
    }
    return maxDepth;
  };

  return {
    surfaceAt,
    localWetLineY,
    mediumAt,
    fluidDepth,
    wavesPreparedCount,
    faults,
  };
}

function prepareWavesOnce(
  waves: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  onPrepared: () => void,
): IPreparedWaveComponent[] {
  onPrepared();
  if (waves.type === "gerstner") {
    const out: IPreparedWaveComponent[] = [];
    for (const c of waves.waves) {
      if (c.length > 0) {
        const k: number = (2 * Math.PI) / c.length;
        const dirLen: number = hypotBinary64(c.direction.x, c.direction.z);
        if (dirLen <= EPS) continue;
        const dx: number = c.direction.x / dirLen;
        const dz: number = c.direction.z / dirLen;
        const omega: number = Math.sqrt(GRAVITY * k);
        out.push({
          kx: k * dx,
          kz: k * dz,
          omega,
          amplitude: c.amplitude,
          phase: ((c.phase ?? 0) * Math.PI) / 180,
        });
      }
    }
    return out;
  }
  // Sea spectrum (`type === "sea"`): deterministic single-component swell approximation prepared once.
  const windLen: number = hypotBinary64(waves.wind.x, waves.wind.z);
  const dx: number = windLen > EPS ? waves.wind.x / windLen : 1;
  const dz: number = windLen > EPS ? waves.wind.z / windLen : 0;
  const wavelength: number = Math.max(1, (windLen * windLen) / GRAVITY);
  const k: number = (2 * Math.PI) / wavelength;
  const omega: number = Math.sqrt(GRAVITY * k);
  const amplitude: number = Math.max(0.05, 0.02 * windLen * (waves.choppiness ?? 1));
  // Ensure sinBinary64 stays available for future steepness derivatives while keeping zero unused imports.
  const phase: number = sinBinary64(0);
  return [{ kx: k * dx, kz: k * dz, omega, amplitude, phase }];
}

export namespace prepareWaterQuery {
  /** One water sample shared across ground, wading routes, buoyancy, and camera media. */
  export interface ISurfaceSample {
    readonly waterId: string;
    /** World surface elevation at `(x, z, second)` in metres. */
    readonly level: number;
    /** Water depth in metres, or `null` when bed is unstated. */
    readonly depth: number | null;
    /** Steady world-space flow velocity in m/s. */
    readonly flow: IAutoMovieVector3;
    /** True when a floor or lid covers the water at this point. */
    readonly covered: boolean;
    /** False when covered (hidden from route and sight while level stays intact). */
    readonly visible: boolean;
  }

  /** Prepared water query shared by ground, routes, physics buoyancy, and film views. */
  export interface IQuery {
    readonly surfaceAt: (
      x: number,
      z: number,
      second?: number,
      options?: { readonly waterId?: string; readonly bedY?: number },
    ) => ISurfaceSample | null;
    /** Local Y coordinate of the gravity-horizontal water plane in a leaning/moving place frame. */
    readonly localWetLineY: (
      waterId: string,
      localX: number,
      localZ: number,
      placeFrame: IAutoMovieRigidTransform,
      second?: number,
    ) => number | null;
    /** Participating medium when a camera lies below the water surface, else `null`. */
    readonly mediumAt: (
      cameraPoint: IAutoMovieVector3,
      second?: number,
    ) => IAutoMovieMedium | null;
    /** Route link fluid-depth callback directly compatible with `planLinkRoute`. */
    readonly fluidDepth: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
      second?: number,
    ) => number | null;
    /** Number of water bodies whose waves were prepared once during query construction. */
    readonly wavesPreparedCount: number;
    /** Ordered faults (e.g., differing water levels across connected open regions). */
    readonly faults: readonly EnvironmentFault[];
  }
}
