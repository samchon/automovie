import { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackSpan } from "./ITrackSpan";
import { commonRange } from "./commonRange";
import { dotRange } from "./dotRange";
import { lengthRange } from "./lengthRange";
import { rateControls } from "./rateControls";
import { speedRange } from "./speedRange";
import { squareRange } from "./squareRange";

/**
 * Enclose the distance of both origins, or its first or second rate.
 *
 * A rate has no value where the distance is 0. The answer is then `null` for a span that
 * could contain such a place.
 */
export function encloseLength(
  span: ITrackSpan,
  order: 0 | 1 | 2,
): IEnclosed | null {
  const { begin, end, seconds, placeErrors: [e0, e1, e2] } = span;
  const first: number = sizeOf(begin.place);
  const last: number = sizeOf(end.place);
  const length: Range = commonRange(
    lengthRange(span.place, e0),
    speedRange(first, last, span.speed * seconds),
  );
  if (order === 0)
    return { least: Math.max(0, length[0]), most: length[1], first, last };
  if (length[0] <= 0) return null;

  const { divideOutwardIntervals, addOutwardIntervals, multiplyOutwardIntervals } = AutoMovieGeometryOutwardIntervalOperations;
  const rates: readonly (readonly number[])[] = rateControls(
    span.place,
    seconds,
  );
  const rate: Range = commonRange(
    divideOutwardIntervals(dotRange(span.place, e0, rates, e1), length),
    [-span.speed, span.speed],
  );
  if (order === 1)
    return { least: rate[0], most: rate[1], first: rateOf(begin), last: rateOf(end) };

  // d'' = (|r'|^2 + r . r'' - d'^2) / d
  const seconds2: readonly (readonly number[])[] = rateControls(rates, seconds);
  const [least, most] = divideOutwardIntervals(
    addOutwardIntervals(
      addOutwardIntervals(
        dotRange(rates, e1, rates, e1),
        dotRange(span.place, e0, seconds2, e2),
      ),
      multiplyOutwardIntervals([-1, -1], squareRange(rate)),
    ),
    length,
  );
  const at = (one: ITrackEnd, index: 0 | 1, distance: number): number =>
    (sizeOf(one.placeRate) ** 2 +
      seconds2.reduce((
        sum: number,
        axis: readonly number[],
        i: number,
      ): number => sum + one.place[i]! * axis[index]!, 0) -
      rateOf(one) ** 2) / distance;
  return { least, most, first: at(begin, 0, first), last: at(end, 1, last) };
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
const sizeOf = (v: Float64Array): number => Math.sqrt(
  v[0]! * v[0]! + v[1]! * v[1]! + v[2]! * v[2]!,
);

const rateOf = ({ place, placeRate }: ITrackEnd): number =>
  (place[0]! * placeRate[0]! +
    place[1]! * placeRate[1]! +
    place[2]! * placeRate[2]!) /
    sizeOf(place);
