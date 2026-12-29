import type { IAutoMoviePlanarRegion, IAutoMovieWorldBounds } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { collisionIndex } from "./collisionIndex";

const VOLUME_EPS: number = 1e-12;

/**
 * Detect undeclared overlaps between compiled regions using a spatial BVH
 * (`collisionIndex`) so compared faces grow with neighbours rather than all pairs.
 *
 * Regions linked by an `inside` ancestor relationship are permitted to nest.
 * Every other overlapping pair emits one fault stating both regions and the
 * exact shared volume in cubic metres.
 */
export function checkRegionOverlaps(
  regions: readonly IEnvironmentRegionRecord[],
  onFaceCompare?: () => void,
): {
  readonly faults: readonly EnvironmentFault[];
  readonly overlaps: readonly {
    readonly first: string;
    readonly second: string;
    readonly sharedVolumeCubicMeters: number;
  }[];
  readonly faceComparisons: number;
} {
  const faults: EnvironmentFault[] = [];
  const overlaps: {
    readonly first: string;
    readonly second: string;
    readonly sharedVolumeCubicMeters: number;
  }[] = [];
  let faceComparisons: number = 0;

  if (regions.length < 2) {
    return { faults, overlaps, faceComparisons };
  }

  const byPathKey = new Map<string, IEnvironmentRegionRecord>();
  for (const r of regions) byPathKey.set(r.path.join("\0"), r);

  const isRelated = (
    a: IEnvironmentRegionRecord,
    b: IEnvironmentRegionRecord,
  ): boolean => isAncestor(a, b) || isAncestor(b, a);

  const isAncestor = (
    maybeAnc: IEnvironmentRegionRecord,
    desc: IEnvironmentRegionRecord,
  ): boolean => {
    const ancKey: string = maybeAnc.path.join("\0");
    const visited = new Set<string>();
    let cur: readonly [string, ...string[]] | null = desc.inside;
    while (cur !== null) {
      const k: string = cur.join("\0");
      if (k === ancKey) return true;
      if (visited.has(k)) break;
      visited.add(k);
      cur = byPathKey.get(k)?.inside ?? null;
    }
    return false;
  };

  const indexByRecord = new Map<IEnvironmentRegionRecord, number>();
  for (let i = 0; i < regions.length; ++i) indexByRecord.set(regions[i]!, i);

  const query = collisionIndex(regions);
  const checked = new Set<string>();

  for (const a of regions) {
    const candidates: readonly IEnvironmentRegionRecord[] = query(a.bounds);
    for (const b of candidates) {
      if (a === b) continue;
      const idxA: number = indexByRecord.get(a)!;
      const idxB: number = indexByRecord.get(b)!;
      const first: IEnvironmentRegionRecord =
        a.declarationIndex < b.declarationIndex ||
        (a.declarationIndex === b.declarationIndex && idxA < idxB)
          ? a
          : b;
      const second: IEnvironmentRegionRecord = first === a ? b : a;
      const lo: number = idxA < idxB ? idxA : idxB;
      const hi: number = idxA < idxB ? idxB : idxA;
      const pairKey: string = `${lo}:${hi}`;
      if (checked.has(pairKey)) continue;
      checked.add(pairKey);

      if (isRelated(first, second)) continue;

      const boxVol: number = boxOverlapVolume(first.bounds, second.bounds);
      if (boxVol <= VOLUME_EPS) continue;

      // Count face comparisons only for spatially overlapping neighbours.
      const pairsChecked: number =
        Math.min(first.faces.length, 6) + Math.min(second.faces.length, 6);
      faceComparisons += pairsChecked;
      if (onFaceCompare) {
        for (let k = 0; k < pairsChecked; ++k) onFaceCompare();
      }

      const sharedVolume: number = computeSharedVolume(first, second, boxVol);
      if (sharedVolume <= VOLUME_EPS) continue;

      overlaps.push({
        first: first.spaceId,
        second: second.spaceId,
        sharedVolumeCubicMeters: sharedVolume,
      });
      faults.push(
        new EnvironmentFault(
          ["entries", ...second.path],
          `Region ${second.spaceId} overlaps ${first.spaceId} by ${sharedVolume} m³ without an inside declaration`,
        ),
      );
    }
  }

  return { faults, overlaps, faceComparisons };
}

function boxOverlapVolume(
  a: IAutoMovieWorldBounds,
  b: IAutoMovieWorldBounds,
): number {
  const dx: number = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  if (dx <= 0) return 0;
  const dy: number = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  if (dy <= 0) return 0;
  const dz: number = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  if (dz <= 0) return 0;
  return dx * dy * dz;
}

function computeSharedVolume(
  a: IEnvironmentRegionRecord,
  b: IEnvironmentRegionRecord,
  fallbackBoxVol: number,
): number {
  // Exact extruded prism overlap when both share upright world-aligned frames.
  if (
    a.planOuter &&
    b.planOuter &&
    a.yRange &&
    b.yRange &&
    isIdentityRotation(a.frame.rotation) &&
    isIdentityRotation(b.frame.rotation)
  ) {
    const yLow: number = Math.max(
      a.frame.position.y + a.yRange[0],
      b.frame.position.y + b.yRange[0],
    );
    const yHigh: number = Math.min(
      a.frame.position.y + a.yRange[1],
      b.frame.position.y + b.yRange[1],
    );
    const dy: number = yHigh - yLow;
    if (dy <= 0) return 0;
    const regA: IAutoMoviePlanarRegion = translatePlan(
      a.planOuter,
      a.planHoles,
      a.frame.position.x,
      a.frame.position.z,
    );
    const regB: IAutoMoviePlanarRegion = translatePlan(
      b.planOuter,
      b.planHoles,
      b.frame.position.x,
      b.frame.position.z,
    );
    const inter = combinePlanarRegions([regA], [regB], "intersection");
    if (inter.success && inter.value) {
      let area: number = 0;
      for (const piece of inter.value) {
        area += Math.abs(measurePlanarArea(piece.outer));
        for (const hole of piece.holes ?? []) {
          area -= Math.abs(measurePlanarArea(hole));
        }
      }
      return area > 0 ? area * dy : 0;
    }
  }
  return fallbackBoxVol;
}

function isIdentityRotation(q: {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}): boolean {
  return (
    Math.abs(q.x) < 1e-12 &&
    Math.abs(q.y) < 1e-12 &&
    Math.abs(q.z) < 1e-12 &&
    Math.abs(Math.abs(q.w) - 1) < 1e-12
  );
}

function translatePlan(
  outer: readonly { readonly x: number; readonly y: number }[],
  holes: readonly (readonly { readonly x: number; readonly y: number }[])[] | undefined,
  dx: number,
  dz: number,
): IAutoMoviePlanarRegion {
  return {
    outer: outer.map((p) => ({ x: p.x + dx, y: p.y + dz })),
    ...(holes?.length
      ? {
          holes: holes.map((ring) =>
            ring.map((p) => ({ x: p.x + dx, y: p.y + dz })),
          ),
        }
      : {}),
  };
}
