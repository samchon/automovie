import type { IAdmitsScratch } from "./IAdmitsScratch";
import { solveTensionSecondDerivatives } from "./solveTensionSecondDerivatives";
import { tensionSegmentsWithinRange } from "./tensionSegmentsWithinRange";

/** Whether the spline at a tension meets the bound; leaves `m` filled. */
export function tensionSplineAdmits(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  n: number,
  period: number,
  tension: number,
  m: { [index: number]: number },
  scratch: IAdmitsScratch,
): boolean {
  solveTensionSecondDerivatives(xs, ys, n, period, tension, m, scratch);
  return tensionSegmentsWithinRange(xs, ys, m, n, period, tension, scratch);
}
