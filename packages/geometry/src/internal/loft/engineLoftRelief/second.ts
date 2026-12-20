import { periodicBSplineWeights } from "../../periodic-bspline/periodicBSplineWeights";
import { basis } from "./basis";

/** Read `basis` with the weights' second derivatives. */
export function second(
  x: number,
  count: number,
): [number, number[], number[], number[]] {
  const [i, w, d] = basis(x, count);
  return [i, w, d, periodicBSplineWeights(x - i, 2)];
}
