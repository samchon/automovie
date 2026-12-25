import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IMeasureSource } from "./IMeasureSource";
import { coordinateCubic } from "./coordinateCubic";
import { coordinateKnots } from "./coordinateKnots";
import { existenceEdges } from "./existenceEdges";
import { missingBody } from "./missingBody";
import { sourceCubics } from "./sourceCubics";

/** The value of a coordinate or the sum of a share, or a rate of it, exact at every second. */
export function sourceCoordinate(
  motion: IAutoMovieStagedMotion,
  use: IAutoMovieResolvedCoordinateUse,
  interval: IAutoMovieMotionInterval,
  order: 0 | 1 | 2,
  unit: AutoMovieStagingUnit,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[use.body]!;
  const numbers: readonly number[] = [...use.coordinates];
  const sum = (second: number): Float64Array => {
    const cubic: Float64Array = new Float64Array(4);
    for (const number of numbers)
      coordinateCubic(motion, body, number, second).forEach((value, index) => {
        cubic[index] = cubic[index]! + value;
      });
    return cubic;
  };
  const left = (second: number): number => {
    // From the left a coordinate is read off the piece that ends there.
    const knots: readonly number[] = [
      motion.interval.start,
      ...coordinateKnots(motion, body, numbers, { start: motion.interval.start, end: second }),
    ];
    const from: number = Math.max(...knots);
    const { cubicAcceleration, cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
    return [cubicValue, cubicRate, cubicAcceleration][order]!(
      sum(from),
      0,
      second - from,
    );
  };
  return sourceCubics(
    unit,
    [
      ...coordinateKnots(motion, body, numbers, interval),
      ...existenceEdges(body),
    ],
    order,
    (second) => missingBody(body, second, "right") ?? sum(second),
    (second) => missingBody(body, second, "left") ?? left(second),
  );
}
