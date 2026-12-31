import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { evaluateCubicScalar } from "../../bernstein-polynomials/evaluateCubicScalar";

/** Evaluate a four-coefficient cubic Bernstein at `t`. */
export function cubic(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
): AutoMovieVector3Tuple {
  function coordinate(k: number): number {
    return evaluateCubicScalar(a[0]![k]!, a[1]![k]!, a[2]![k]!, a[3]![k]!, t);
  }
  return [coordinate(0), coordinate(1), coordinate(2)];
}
