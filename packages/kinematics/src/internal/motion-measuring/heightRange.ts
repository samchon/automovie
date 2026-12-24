import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackSpan } from "./ITrackSpan";
import { cubicControlRange } from "./cubicControlRange";
import { speedRange } from "./speedRange";

/**
 * Enclose the height of a point of the second frame over the XZ plane of the first one.
 *
 * It is a component of the place and of the three axes together, so one cubic with the sum
 * of their errors.
 */
export function heightRange(
  span: ITrackSpan,
  point: IAutoMovieVector3,
): IEnclosed {
  const { place, axes, seconds, placeErrors, axesErrors, speed, turning } = span;
  const controls: readonly number[] = place[1]!.map(
    (value, index) => value + point.x * axes[1]![index]! + point.y * axes[4]![index]! + point.z * axes[7]![index]!,
  );
  const [first, last] = [controls[0]!, controls[3]!];
  if (seconds === 0) return { least: first, most: first, first, last };
  const arm: number = AutoMovieGeometryVector3.length(point);
  // A rate that nobody bounds and an arm of 0 have no product.
  const lever = (rate: number): number => (arm === 0 ? 0 : arm * rate);
  const cubic = cubicControlRange(
    controls,
    seconds,
    0,
    placeErrors[0] + lever(axesErrors[0]),
  );
  const travel = speedRange(first, last, (speed + lever(turning)) * seconds);
  return {
    least: Math.max(cubic[0], travel[0]),
    most: Math.min(cubic[1], travel[1]),
    first,
    last,
  };
}
