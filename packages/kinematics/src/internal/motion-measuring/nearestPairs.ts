import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { sweepPairWindows } from "./sweepPairWindows";

/**
 * Select the ordered pairs that can supply the least signed distance at a sample.
 *
 * Separate enclosing balls first along one axis, then by their squared distance.
 * The sum of the absolute centre offsets and the radii bounds their furthest
 * points above. Keep ties, overlaps and the first pair of each link so every
 * placement is checked in its original order. Surfaces can return estimates and
 * containment takes a different extremum, so neither is culled.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl/blob/master/include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h)
 *   for rejecting a distance query by separation of its bounds.
 */
export function nearestPairs(
  { balls, cores }: AutoMoviePhysicsClearancePreparing.IPrepared,
  pairs: readonly AutoMoviePhysicsClearanceProof.IPair[],
): (
  frames: readonly IAutoMovieRigidTransform[],
) => readonly number[] | undefined {
  if (
    pairs.length <= 1 ||
    pairs.some(({ type }) => type === "inside") ||
    cores.some((row) => row.length === 0 || row.includes(null))
  )
    return () => undefined;
  const local = cores.map((row, i) => {
    let uncertainty = 0;
    for (const core of row)
      uncertainty = Math.max(uncertainty, core!.tolerance);
    const radius = balls[4 * i + 3]! + uncertainty;
    const point = {
      x: balls[4 * i]!,
      y: balls[4 * i + 1]!,
      z: balls[4 * i + 2]!,
    };
    const size = Math.abs(point.x) + Math.abs(point.y) + Math.abs(point.z) + radius;
    return { point, size, radius };
  });
  // A run excludes the first pair of each link. Omitted columns (the same
  // link on both sides) split the run without changing its request indices.
  const seen: Set<number> = new Set();
  const runs: [row: number, column: number, start: number, end: number][] = [];
  let first: number = cores.length;
  let last: number = 0;
  let optional: number = 0;
  for (const [i, { a, b }] of pairs.entries()) {
    if (seen.has(a) && seen.has(b)) {
      const prior = runs.at(-1);
      if (
        prior &&
        prior[0] === a &&
        prior[3] === i &&
        prior[1] + i - prior[2] === b
      )
        prior[3] = i + 1;
      else runs.push([a, b, i, i + 1]);
      first = Math.min(first, b);
      last = Math.max(last, b);
      ++optional;
    }
    seen.add(a);
    seen.add(b);
  }
  if (optional === 0) return () => undefined;
  // Each monotone axis takes one check per column and per run.
  // Each of its two cursors advances at most once per column and
  // makes at most one stopping comparison per run.
  const sweep: boolean = optional >
    3 * (1 +
    2) * (last - first +
    1 +
    runs.length);
  return (frames) => {
    let radiusMax: number = 0;
    const centres = frames.map((frame, i) => {
      const { point, size, radius } = local[i]!;
      const p = frame.position;
      // Include translation and local centre separately even when they
      // cancel. A unit-quaternion turn has three coordinates, each with
      // at most 1 + 3 * 4 absolute input weights (v, w*t and two cross
      // terms). Each crosses at most eight operations through translation.
      const extent: number = Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z) + size;
      // Enclose both the centre and a transformed supporting point.
      const rounding: number = 2 * 3 * (1 + 3 * 4) * 8 * (Number.EPSILON * extent + Number.MIN_VALUE);
      const inflated: number = radius + rounding;
      radiusMax = Math.max(radiusMax, inflated);
      return {
        ...AutoMovieGeometryRigidTransform.preparePoint(frame)(point),
        radius: inflated,
      };
    });
    return sweepPairWindows(
      centres,
      pairs,
      runs,
      first,
      last,
      sweep,
      radiusMax,
    );
  };
}
