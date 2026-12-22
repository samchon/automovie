import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { measureRigidTransformShellError } from "./measureRigidTransformShellError";

/**
 * Compute the worst-case object-space shell-point displacement (metres) across
 * a pose of world rigid bone transforms and their per-bone shell radii.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/transform_metrics.h:40-212`.
 */
export function measureShellPointError(
  exact: readonly IAutoMovieRigidTransform[],
  candidate: readonly IAutoMovieRigidTransform[],
  shellRadii: readonly number[],
): number {
  const count: number = exact.length;
  if (candidate.length !== count || shellRadii.length !== count)
    throw new RangeError(
      "Exact transforms, candidate transforms, and shell radii must have equal length.",
    );
  let worst: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const err: number = measureRigidTransformShellError(
      exact[i]!,
      candidate[i]!,
      shellRadii[i]!,
    );
    if (err > worst) worst = err;
  }
  return worst;
}
