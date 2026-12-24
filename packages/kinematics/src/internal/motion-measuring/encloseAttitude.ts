import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackSpan } from "./ITrackSpan";
import { angleRange } from "./angleRange";
import { commonRange } from "./commonRange";
import { cubicControlRange } from "./cubicControlRange";
import { lengthRange } from "./lengthRange";
import { speedRange } from "./speedRange";

/**
 * Enclose the whole turn between two attitudes, in radians from 0 to half a turn.
 *
 * With `R` as the attitude of one seen from the other, `cos = (trace R - 1) / 2`, and the sine
 * is the length of the vector in `(R - R^T) / 2`. Both are sums of one error of each axis over
 * two.
 */
export function encloseAttitude(
  { axes, axesErrors: [error], begin, end, seconds, turning }: ITrackSpan,
): IEnclosed {
  const half = (
    a: readonly number[],
    b: readonly number[],
  ): readonly number[] => a.map((one, index) => (one - b[index]!) / 2);
  const cosine: readonly number[] = axes[0]!.map(
    (one, index) => (one + axes[4]![index]! + axes[8]![index]! - 1) / 2,
  );
  const sine: readonly (readonly number[])[] = [
    half(axes[5]!, axes[7]!),
    half(axes[6]!, axes[2]!),
    half(axes[1]!, axes[3]!),
  ];
  const [first, last]: readonly [number, number] = [
    turnOf(begin.axes),
    turnOf(end.axes),
  ];
  const range: Range = commonRange(
    angleRange(
      commonRange(cubicControlRange(cosine, seconds, 0, 1.5 * error), [-1, 1]),
      commonRange(lengthRange(sine, 1.5 * error), [0, 1]),
    ),
    speedRange(first, last, turning * seconds),
  );
  return { least: range[0], most: range[1], first, last };
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

function turnOf(axes: Float64Array): number {
  const [x, y, z]: readonly number[] = [
    axes[5]! - axes[7]!,
    axes[6]! - axes[2]!,
    axes[1]! - axes[3]!,
  ];
  return AutoMovieGeometryMath.atan2(
    Math.sqrt(x! * x! + y! * y! + z! * z!),
    axes[0]! + axes[4]! + axes[8]! - 1,
  );
}
