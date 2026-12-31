import { nestedCoordinateRounding } from "../../scalar-arithmetic/nestedCoordinateRounding";
import type { ISegmentGap } from "./ISegmentGap";

/**
 * Find the parameter in `[0, 1]` at which the gap of a widened segment is least.
 *
 * The distance of a line from one face, edge, corner or round axis is linear, or its square is quadratic,
 * and the radius is linear. The two ends of a stretch over one such feature therefore give its least place
 * in closed form. Between two features the tangents of both sides meet near the kink, and never above the
 * gap itself. The search ends as soon as they meet no lower than the least gap that was read, or on a stretch
 * of a nanometre on a limb's segment.
 *
 * The first end wins a tie, and then the second one.
 *
 * @param read The gap at a parameter. It is convex.
 * @param rise Rise of the radius over the segment, metres.
 * @param size Greatest coordinate of the segment in the frame of the shape, metres. Gaps that differ by
 *   less than the rounding of it are one.
 * @reference Kelley (1960), "The Cutting-Plane Method for Solving Convex Programs": the least place of a
 *   convex function between its tangents
 */
export function lowestSegmentGap(
  read: (parameter: number) => ISegmentGap,
  rise: number,
  size: number,
): number {
  let left: IPlace = { at: 0, ...read(0) };
  if (left.slope >= 0) return 0;
  let right: IPlace = { at: 1, ...read(1) };
  let best: IPlace = right.gap < left.gap ? right : left;
  if (right.slope <= 0) return best.at;
  const rounding: number = nestedCoordinateRounding(
    size + Math.abs(left.gap) + Math.abs(right.gap),
  );
  let turn: number = 0;
  while (right.at - left.at > ALONG) {
    const width: number = right.at - left.at;
    const slack: number = (right.gap - left.gap - right.slope * width) /
      (left.slope - right.slope);
    if (best.gap - (left.gap + left.slope * slack) <= rounding) break;
    const guesses: readonly number[] = [
      left.at + (settle(left, right, rise) ?? 0),
      left.at + slack,
      left.at + width / 2,
    ];
    while (turn < 2 && (guesses[turn]! <= left.at || guesses[turn]! >= right.at))
      ++turn;
    const place: IPlace = { at: guesses[turn]!, ...read(guesses[turn]!) };
    if (place.gap < best.gap) best = place;
    if (place.slope < 0) left = place;
    else if (place.slope > 0) right = place;
    else break;
    // A guess that keeps more than half of the stretch gives way to the next kind of guess.
    turn = right.at - left.at > width / 2 ? (turn + 1) % 3 : 0;
  }
  return best.at;
}

/** How far behind the left end the gap is least if both ends lie over one feature, or `null` where that is not told. */
function settle(left: IPlace, right: IPlace, rise: number): number | null {
  if (left.reach < 0 || right.reach < 0) return null;
  // Half the slope of the squared distance, which is linear.
  const start: number = left.reach * (left.slope + rise);
  const square: number = (right.reach * (right.slope + rise) - start) /
    (right.at - left.at);
  // A distance that is not curved has no least place of its own. Neither has one that the radius outruns.
  const curve: number = square * (square - rise * rise);
  if (square <= 0 || curve <= 0) return null;
  const middle: number = -start / square;
  const nearest: number = Math.sqrt(
    Math.max(0, left.reach * left.reach + start * middle),
  );
  return middle + (rise * nearest) / Math.sqrt(curve);
}

/** A gap with its parameter. */
interface IPlace extends ISegmentGap {
  readonly at: number;
}

/** Share of the length of a segment to which its nearest place is told. */
const ALONG: number = 1e-9;
