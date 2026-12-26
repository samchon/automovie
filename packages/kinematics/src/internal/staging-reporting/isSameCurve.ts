import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Whether two curves are written by the same numbers. One that repeats is compared by identity alone. */
export function isSameCurve(
  a: IAutoMovieStagedCurve,
  b: IAutoMovieStagedCurve,
): boolean {
  return a === b ||
    (!a.repeats &&
      !b.repeats &&
      isSameRow(a.times, b.times) &&
      isSameRow(a.coefficients, b.coefficients));
}

function isSameRow(a: Float64Array, b: Float64Array): boolean {
  return a.length === b.length && a.every((one, index) => one === b[index]);
}
