import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackSpan } from "./ITrackSpan";
import { lengthRange } from "./lengthRange";
import { rateControls } from "./rateControls";
import { turningOf } from "./turningOf";

/**
 * Enclose how far the velocity of the second frame, in the axes of the first one, is from
 * a wanted one, in metres and radians per second.
 *
 * The turning speed is `w = 1/2 sum of d x d'` over the three axes `d`. It is only read at
 * the ends, so its range is not bounded here.
 */
export function encloseSpeed(
  span: ITrackSpan,
  turning: boolean,
  want: IAutoMovieVector3,
): IEnclosed {
  const wanted: readonly number[] = [want.x, want.y, want.z];
  const away = (end: ITrackEnd): number => {
    const speed: Float64Array = turning ? turningOf(end) : end.placeRate;
    return Math.sqrt(
      wanted.reduce((sum, value, axis) => sum + (speed[axis]! - value) ** 2, 0),
    );
  };
  const [first, last] = [away(span.begin), away(span.end)];
  if (turning || span.seconds === 0)
    return { least: -Infinity, most: Infinity, first, last };
  const missed: readonly (readonly number[])[] = rateControls(span.place, span.seconds).map(
    (axis, index) => axis.map((value) => value - wanted[index]!),
  );
  const [least, most] = lengthRange(missed, span.placeErrors[1]);
  return { least: Math.max(0, least), most, first, last };
}
