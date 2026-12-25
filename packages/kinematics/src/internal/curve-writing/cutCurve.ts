import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Take the part of a curve between two seconds inside it. No value changes.
 *
 * A piece that is cut keeps its cubic, and the one that begins at the cut has it written
 * from there.
 */
export function cutCurve(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): IAutoMovieStagedCurve {
  const { times, width } = curve;
  const last: number = times.length - 1;
  if (start <= times[0]! && times[last]! <= end) return curve;
  const first: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    start,
    "right",
  ).piece;
  const final: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    end,
    "left",
  ).piece;
  const from: number = Math.max(start, times[0]!);
  const coefficients: Float64Array = curve.coefficients.slice(
    4 * width * first,
    4 * width * (final + 1),
  );
  for (let component: number = 0; component < width; ++component)
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
      coefficients,
      4 * component,
      coefficients,
      4 * component,
      from - times[first]!,
    );
  return {
    kind: curve.kind,
    width,
    times: Float64Array.of(
      from,
      ...times.subarray(first + 1, final + 1),
      Math.min(end, times[last]!),
    ),
    coefficients,
  };
}
