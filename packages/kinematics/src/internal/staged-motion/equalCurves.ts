import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { equalNumbers } from "./equalNumbers";

/** Whether two curves of one kind state the same numbers. */
export function equalCurves(
  a: IAutoMovieStagedCurve,
  b: IAutoMovieStagedCurve,
): boolean {
  if (a === b) return true;
  if (
    !equalNumbers(a.times, b.times) ||
    !equalNumbers(a.coefficients, b.coefficients)
  )
    return false;
  if (!a.repeats || !b.repeats) return a.repeats === b.repeats;
  return a.repeats.count === b.repeats.count &&
    equalNumbers(a.repeats.rise, b.repeats.rise);
}
