import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Lead numbers to nothing, in value and in rate, or `null` when there is nothing. */
export function fadeCurve(
  kind: IAutoMovieStagedCurve["kind"],
  {
    values,
    rates,
  }: { readonly values: Float64Array; readonly rates: Float64Array },
  start: number,
  end: number,
): IAutoMovieStagedCurve | null {
  if (values.every((one) => one === 0) && rates.every((one) => one === 0))
    return null;
  const coefficients: Float64Array = new Float64Array(4 * values.length);
  values.forEach((value, c): void => {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * c,
      end - start,
      value,
      rates[c]!,
      0,
      0,
    );
  });
  return {
    kind,
    width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4,
    times: Float64Array.of(start, end),
    coefficients,
  };
}
