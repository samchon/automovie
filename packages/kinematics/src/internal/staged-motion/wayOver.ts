import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveTrack } from "./ICurveTrack";
import { locatePiece } from "./locatePiece";

/**
 * Part of the whole way of a component by which a way between two knots is widened.
 *
 * It is the difference of two sums, and each addition may lose half a unit in the last
 * place of the sum. This covers 8,192 knots at once and 10^7 where the losses are random.
 */
const ROUNDING: number = 1 / 1099511627776;

/**
 * The way (total variation) that one component covers between two seconds: every turn back counts,
 * so it is never below the distance of any two of its values there. It is 0 where nothing moves.
 *
 * @reference [C. de Boor, A Practical Guide to Splines (Springer, rev. ed., 2001), Ch. IV]: piecewise cubic evaluation and derivative-root total variation over knot intervals.
 */
export function wayOver(
  { width, knots, stretches, ways, moved }: ICurveTrack,
  component: number,
  from: number,
  to: number,
): number {
  if (from >= to || !stretches.length) return 0;
  const first: number = locatePiece(knots, stretches.length, from, "right");
  const last: number = locatePiece(knots, stretches.length, to, "left");
  const travel = (stretch: number, begin: number, end: number): number =>
    AutoMovieGeometryCubicPieceOperations.cubicTravel(
      stretches[stretch]!.coefficients,
      4 * component,
      begin - knots[stretch]!,
      end - knots[stretch]!,
    );
  if (first === last) return travel(first, from, to);
  const [low, high] = [
    width * (first + 1) + component,
    width * last + component,
  ];
  const whole: number = moved[high] === moved[low]
    ? 0
    : ways[high]! - ways[low]! + ROUNDING * ways[width * stretches.length + component]!;
  return travel(first, from, knots[first + 1]!) +
    whole +
    travel(last, knots[last]!, to);
}
