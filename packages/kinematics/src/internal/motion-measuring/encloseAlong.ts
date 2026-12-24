import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackSpan } from "./ITrackSpan";
import { commonRange } from "./commonRange";
import { cubicControlRange } from "./cubicControlRange";
import { mixControls } from "./mixControls";
import { mixNumbers } from "./mixNumbers";
import { rateControls } from "./rateControls";
import { speedRange } from "./speedRange";

/**
 * Enclose the distance along a direction of the first frame, or its first or second rate.
 *
 * The values at the ends of a second rate are those of the cubic, because a reading of a
 * motion has none.
 */
export function encloseAlong(
  span: ITrackSpan,
  direction: IAutoMovieVector3,
  order: 0 | 1 | 2,
): IEnclosed {
  const { begin, end, seconds } = span;
  const controls: readonly number[] = mixControls(span.place, direction);
  const range: Range = cubicControlRange(
    controls,
    seconds,
    order,
    span.placeErrors[order],
  );
  if (order === 0) {
    const first: number = mixNumbers(begin.place, 0, direction);
    const last: number = mixNumbers(end.place, 0, direction);
    const [least, most] = commonRange(
      range,
      speedRange(first, last, span.speed * seconds),
    );
    return { least, most, first, last };
  }
  if (order === 1) {
    const [least, most] = commonRange(range, [-span.speed, span.speed]);
    return {
      least,
      most,
      first: mixNumbers(begin.placeRate, 0, direction),
      last: mixNumbers(end.placeRate, 0, direction),
    };
  }
  const [first, last] = rateControls(
    rateControls([controls], seconds),
    seconds,
  )[0]!;
  return { least: range[0], most: range[1], first: first!, last: last! };
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
