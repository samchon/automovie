import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

/**
 * Select the ordered pairs that can supply the least signed distance at a sample.
 *
 * The distance along any one axis between two enclosing balls is a lower bound.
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
): (frames: readonly IAutoMovieRigidTransform[]) => readonly number[] | undefined {
  if (
    pairs.length <= 1 ||
    pairs.some(({ type }) => type === "inside") ||
    cores.some((row) => row.length === 0 || row.includes(null))
  )
    return () => undefined;
  const local = cores.map((row, i) => {
    let uncertainty = 0;
    for (const core of row) uncertainty = Math.max(uncertainty, core!.tolerance);
    const radius = balls[4 * i + 3]! + uncertainty;
    const point = { x: balls[4 * i]!, y: balls[4 * i + 1]!, z: balls[4 * i + 2]! };
    const size = Math.abs(point.x) + Math.abs(point.y) + Math.abs(point.z) + radius;
    return { point, size, radius };
  });
  const seen = new Set<number>();
  const required = pairs.map(({ a, b }) => {
    const first = !seen.has(a) || !seen.has(b);
    seen.add(a);
    seen.add(b);
    return first;
  });
  return (frames) => {
    const centres = frames.map((frame, i) => {
      const { point, size, radius } = local[i]!;
      const p = frame.position;
      // The measured distance projects two rounded world witnesses. Include
      // the translation and the local centre separately even when they cancel.
      // A unit-quaternion turn has three coordinates, each with at most
      // 1 + 3 * 4 absolute input weights (v, w*t and two cross terms).
      // A term crosses at most eight operations through the translation.
      const extent = Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z) + size;
      // Enclose the centre and a projected witness, including subnormal steps.
      const rounding = 2 * 3 * (1 + 3 * 4) * 8 * (Number.EPSILON * extent + Number.MIN_VALUE);
      return {
        ...AutoMovieGeometryRigidTransform.preparePoint(frame)(point),
        radius: radius + rounding,
      };
    });
    const selected: number[] = [];
    let upper: number = Infinity;
    for (let i = 0; i < pairs.length; ++i) {
      const { a, b } = pairs[i]!;
      const one = centres[a]!;
      const other = centres[b]!;
      const dx = Math.abs(one.x - other.x);
      const dy = Math.abs(one.y - other.y);
      const dz = Math.abs(one.z - other.z);
      const reach = one.radius + other.radius;
      if (!required[i] && Math.max(dx, dy, dz) > upper + reach) continue;
      selected.push(i);
      upper = Math.min(upper, dx + dy + dz + reach);
    }
    return selected.length < pairs.length ? selected : undefined;
  };
}
