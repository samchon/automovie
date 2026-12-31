import type { ILoftRingWorkspace } from "./ILoftRingWorkspace";
import { createLoftRingWorkspace } from "./createLoftRingWorkspace";

type Vector = readonly [number, number, number];

/**
 * Precompute the tangent-plane affine area and quadratic edge-sum invariants of
 * every face in a vertex's ring once, so repeated Newton steps and line-search
 * halvings evaluate `readLoftRing` without re-reading neighbor positions,
 * recomputing opposing edges or cross products, or allocating 3D tuples.
 *
 * For `at = from + u * s + v * t` with orthonormal `(s, t)`:
 * - `area(u, v) = area0 + aS * u + aT * v`
 * - `edges(u, v) = edges0 + lS0 * u + lT0 * v + 2 * (u^2 + v^2)`
 * - `d(edges)/du = lS0 + 4 * u`, `d(edges)/dv = lT0 + 4 * v`
 */
export function prepareLoftRing({
  positions,
  facing,
  from,
  axes,
  sides,
  round,
}: {
  readonly positions: ArrayLike<number>;
  readonly facing: ArrayLike<number>;
  readonly from: Vector;
  readonly axes: readonly [Vector, Vector];
  readonly sides: ArrayLike<number>;
  readonly round: number;
}): {
  readonly sum: (u: number, v: number) => number;
  readonly full: (
    u: number,
    v: number,
  ) => readonly [
    sum: number,
    slope: number,
    aside: number,
    bend: number,
    both: number,
    across: number,
  ];
} {
  const work: ILoftRingWorkspace = createLoftRingWorkspace(sides.length / 2);
  // Pre-sized to `sides.length / 2` so `probeZero` populates coefficients in one pass over `positions`.
  work.probeZero(positions, facing, from, axes, sides, round);
  work.prepare();
  return {
    sum(u: number, v: number): number {
      return work.sum(u, v);
    },
    full(
      u: number,
      v: number,
    ): readonly [number, number, number, number, number, number] {
      const res: Float64Array = work.full(u, v);
      return [res[0]!, res[1]!, res[2]!, res[3]!, res[4]!, res[5]!];
    },
  };
}
