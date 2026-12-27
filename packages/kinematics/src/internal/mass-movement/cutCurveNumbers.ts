import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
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
  { times, coefficients, width, repeats }: IAutoMovieStagedCurve,
  { begin, end, side }: IMassSpan,
): readonly (readonly number[])[] {
  const middle = begin + (end - begin) / 2;
  const { piece, pass, seconds, outside } = Cubic.locateCurvePiece(
    times,
    middle,
    begin === end ? side ?? "right" : middle === end ? "left" : "right",
    repeats?.count ?? 1,
  );
  const read: Float64Array = new Float64Array(4);
  return Array.from({ length: width }, (_, component): readonly number[] => {
    Cubic.restartCubicPiece(
      read,
      0,
      coefficients,
      4 * (width * piece + component),
      outside ? seconds : begin - Cubic.curveKnotSecond(times, piece, pass),
    );
    if (repeats) read[0]! += pass * repeats.rise[component]!;
    return outside ? [read[0]!, 0, 0, 0] : Array.from(read);
  });
}
