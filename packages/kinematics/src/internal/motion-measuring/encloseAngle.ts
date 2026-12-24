import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackSpan } from "./ITrackSpan";
import { angleRange } from "./angleRange";
import { commonRange } from "./commonRange";
import { crossControls } from "./crossControls";
import { cubicControlRange } from "./cubicControlRange";
import { lengthRange } from "./lengthRange";
import { mixControls } from "./mixControls";
import { pointAxis } from "./pointAxis";
import { pointAxisControls } from "./pointAxisControls";
import { rateControls } from "./rateControls";
import { speedRange } from "./speedRange";
import { squareRange } from "./squareRange";

/**
 * Enclose the angle in space between an axis of the first frame and one of the second, or
 * its first or second rate, in radians.
 *
 * A rate has no value where the axes are parallel. The answer is then `null` for a span that
 * could contain such a place.
 */
export function encloseAngle(
  span: ITrackSpan,
  axisA: IAutoMovieVector3,
  axisB: IAutoMovieVector3,
  order: 0 | 1 | 2,
): IEnclosed | null {
  const { seconds, axesErrors: [e0, e1, e2] } = span;
  const { cross, dot, length } = AutoMovieGeometryVector3;
  const from: IAutoMovieVector3 = pointAxis(span.begin.axes, axisB);
  const to: IAutoMovieVector3 = pointAxis(span.end.axes, axisB);
  const angleOf = (d: IAutoMovieVector3): number => AutoMovieGeometryMath.atan2(
    length(cross(axisA, d)),
    dot(axisA, d),
  );
  const axis: readonly (readonly number[])[] = pointAxisControls(
    span.axes,
    axisB,
  );
  const along: readonly number[] = mixControls(axis, axisA);
  const cosine: Range = commonRange(
    cubicControlRange(along, seconds, 0, e0),
    [-1, 1],
  );
  const sine: Range = commonRange(
    lengthRange(crossControls(axisA, axis), e0),
    [0, 1],
  );
  const first: number = angleOf(from);
  const last: number = angleOf(to);
  const angle: Range = commonRange(
    angleRange(cosine, sine),
    speedRange(first, last, span.turning * seconds),
  );
  if (order === 0) return { least: angle[0], most: angle[1], first, last };
  if (sine[0] <= 0) return null;

  const { divideOutwardIntervals, addOutwardIntervals, multiplyOutwardIntervals } = AutoMovieGeometryOutwardIntervalOperations;
  const against: IAutoMovieVector3 = { x: -axisA.x, y: -axisA.y, z: -axisA.z };
  const rate: Range = commonRange(
    divideOutwardIntervals(
      cubicControlRange(mixControls(axis, against), seconds, 1, e1),
      sine,
    ),
    [-span.turning, span.turning],
  );
  const rateFrom: number = dot(against, pointAxis(span.begin.axesRate, axisB)) /
    length(cross(axisA, from));
  const rateTo: number = dot(against, pointAxis(span.end.axesRate, axisB)) /
    length(cross(axisA, to));
  if (order === 1)
    return { least: rate[0], most: rate[1], first: rateFrom, last: rateTo };

  // u'' = (-a . d'' - cos u u'^2) / sin u
  const bend: readonly number[] = rateControls(
    rateControls([mixControls(axis, against)], seconds),
    seconds,
  )[0]!;
  const [least, most] = divideOutwardIntervals(
    addOutwardIntervals(
      cubicControlRange(mixControls(axis, against), seconds, 2, e2),
      multiplyOutwardIntervals([-cosine[1], -cosine[0]], squareRange(rate)),
    ),
    sine,
  );
  return {
    least,
    most,
    first: (bend[0]! - dot(axisA, from) * rateFrom * rateFrom) / length(cross(axisA, from)),
    last: (bend[1]! - dot(axisA, to) * rateTo * rateTo) / length(cross(axisA, to)),
  };
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
