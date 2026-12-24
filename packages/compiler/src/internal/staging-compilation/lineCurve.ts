import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Write numbers that change evenly from one second to a later one. */
export function lineCurve(
  kind: IAutoMovieStagedCurve["kind"],
  start: number,
  end: number,
  from: ArrayLike<number>,
  to: ArrayLike<number>,
): IAutoMovieStagedCurve {
  const seconds: number = end - start;
  const coefficients: Float64Array = new Float64Array(4 * from.length);
  for (let component: number = 0; component < from.length; ++component) {
    const slope: number = (to[component]! - from[component]!) / seconds;
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * component,
      seconds,
      from[component]!,
      slope,
      to[component]!,
      slope,
    );
  }
  return {
    kind,
    width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4,
    times: Float64Array.of(start, end),
    coefficients,
  };
}
