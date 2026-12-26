import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A curve of one number from its knots and four coefficients for each piece between them. */
export function scalarPieces(
  times: ArrayLike<number>,
  coefficients: ArrayLike<number>,
): IAutoMovieStagedCurve {
  return {
    kind: "scalar",
    width: 1,
    times: times instanceof Float64Array ? times : Float64Array.from(times),
    coefficients: coefficients instanceof Float64Array
      ? coefficients
      : Float64Array.from(coefficients),
  };
}
