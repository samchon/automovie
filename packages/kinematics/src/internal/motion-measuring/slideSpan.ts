import type { ITrackSpan } from "./ITrackSpan";
import { lengthRange } from "./lengthRange";
import { rateControls } from "./rateControls";

/**
 * Bound the length of the way of the second frame's origin along some axes of the first one, its
 * XZ plane when none are named.
 *
 * It is no shorter than the straight line between both ends. It is no longer than the
 * control polygon of the cubic with the greatest difference of both speeds, and no longer
 * than the greatest speed allows.
 */
export function slideSpan(
  { seconds, place, placeErrors, speed, begin, end }: ITrackSpan,
  axes: readonly number[] = [0, 2],
): ISlide {
  const plane: readonly (readonly number[])[] = axes.map(
    (axis) => place[axis]!,
  );
  const side = (from: number, to: number): number =>
    Math.sqrt(
      plane.reduce((sum, axis) => sum + (axis[to]! - axis[from]!) ** 2, 0),
    );
  const rates: readonly (readonly number[])[] = rateControls(plane, seconds);
  const [slow, fast] = lengthRange(rates, placeErrors[1]);
  const length = (rate: Float64Array): number => Math.sqrt(
    axes.reduce((sum, axis) => sum + rate[axis]! ** 2, 0),
  );
  const most: number = Math.min(
    side(0, 1) + side(1, 2) + side(2, 3) + seconds * placeErrors[1],
    speed * seconds,
    fast * seconds,
  );
  return {
    // Where nothing moves, what both ends differ by is the rounding of two readings.
    least: Math.min(side(0, 3), most),
    most,
    speeds: [length(begin.placeRate), length(end.placeRate), Math.max(0, slow), Math.min(fast, speed)],
  };
}

/** The way that a point goes along a plane over one span. */
interface ISlide {
  /** No shorter way joins both ends. */
  readonly least: number;

  /** No way of this span is longer. Infinite where nothing bounds the motion. */
  readonly most: number;

  /** Its speed at the begin and at the end, then the least and the greatest one of the span. */
  readonly speeds: readonly [number, number, number, number];
}
