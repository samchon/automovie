import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

/**
 * Adapt matrix rows to the engine's three-column linear solver without
 * mutation.
 * Parameter a: Three matrix rows, read only.
 * Parameter b: Three right-hand-side components, read only.
 * Returns: A fresh solution, or null for a matrix the engine's singularity
 * test rejects.
 *
 * States row orientation, the right-hand side, input ownership and the
 * nullable result. Delegates the unchanged Cramer solve and
 * determinant-to-column-norm rejection to AutoMovieEngineSolidVector.solve3;
 * this is not a conditioning or error certificate. Copy three columns and
 * the right-hand side, then delegate. Preserves the shooting solver's prior
 * singular behavior without a clamp, damping term or alternate numeric
 * policy. Constant work and storage for the fixed three-by-three system.
 * One adapter serves both the linearized takeoff start and every Newton
 * correction; the determinant algebra remains engine-owned. Input rows and
 * right-hand side are never mutated or retained; only fresh triples reach
 * the engine solver, and only its fresh result escapes.
 */
export function solve(
  a: readonly number[][],
  b: readonly number[],
): number[] | null {
  function column(c: number): AutoMovieVector3Tuple {
    return [a[0]![c]!, a[1]![c]!, a[2]![c]!];
  }
  return AutoMovieEngineSolidVector.solve3(column(0), column(1), column(2), [
    b[0]!,
    b[1]!,
    b[2]!,
  ]);
}
