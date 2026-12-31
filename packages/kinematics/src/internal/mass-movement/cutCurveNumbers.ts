import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IMassSpan } from "./IMassSpan";

/**
 * Read a curve over a span within one of its pieces, from the begin of the span on.
 *
 * The piece is the one in the middle of the span, because a cut may stand beside a knot
 * by the rounding of its second. Outside its times a curve keeps the value of the
 * nearest end.
 *
 * @returns The four coefficients of each component.
 */
export function cutCurveNumbers(
  { times, coefficients, width, repeats, terminal }: IAutoMovieStagedCurve,
  { begin, end, side }: IMassSpan,
): readonly (readonly number[])[] {
  const middle = begin + (end - begin) / 2;
  const { piece, pass, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    middle,
    begin === end ? side ?? "right" : middle === end ? "left" : "right",
    repeats?.count ?? 1,
  );
  // A jump after the final pass belongs only to the outgoing hold.
  // Its value is stored before the last repeat rise, like the pieces.
  if (outside) return Array.from({ length: width }, (_, component) => {
    const value = seconds > 0 && terminal
      ? terminal[component]!
      : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (width * piece + component), seconds);
    return [value + (repeats ? pass * repeats.rise[component]! : 0), 0, 0, 0];
  });
  const read: Float64Array = new Float64Array(4);
  const offset = begin - AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass);
  return Array.from({ length: width }, (_, component): readonly number[] => {
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
      read,
      0,
      coefficients,
      4 * (width * piece + component),
      offset,
    );
    if (repeats) read[0]! += pass * repeats.rise[component]!;
    return Array.from(read);
  });
}
