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
  const count: number = stretches.length;
  if (from >= to || count === 0) return 0;
  // Whole-track still early-out: zero movement on this component skips binary search and cubicTravel.
  if (moved[width * count + component] === 0) return 0;
  const first: number = locatePiece(knots, count, from, "right");
  const last: number = locatePiece(knots, count, to, "left");
  const firstBase: number = width * first + component;
  const lastEnd: number = width * (last + 1) + component;
  if (moved[lastEnd] === moved[firstBase]) return 0;
  const offset: number = 4 * component;
  if (first === last) {
    const start: number = knots[first]!;
    return AutoMovieGeometryCubicPieceOperations.cubicTravel(
      stretches[first]!.coefficients,
      offset,
      from - start,
      to - start,
    );
  }
  const low: number = firstBase + width;
  const high: number = width * last + component;
  const head: number = moved[low] === moved[firstBase]
    ? 0
    : AutoMovieGeometryCubicPieceOperations.cubicTravel(
        stretches[first]!.coefficients,
        offset,
        from - knots[first]!,
        knots[first + 1]! - knots[first]!,
      );
  const whole: number = moved[high] === moved[low]
    ? 0
    : ways[high]! - ways[low]! + ROUNDING * ways[width * count + component]!;
  const tail: number = moved[lastEnd] === moved[high]
    ? 0
    : AutoMovieGeometryCubicPieceOperations.cubicTravel(
        stretches[last]!.coefficients,
        offset,
        0,
        to - knots[last]!,
      );
  return head + whole + tail;
}
