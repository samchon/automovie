import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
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
    // Restart all summands at the same last cut, so the sum rounds
    // just as it does in the enclosure of the piece ending here.
    let from: number = motion.interval.start;
    for (const number of numbers) {
      const curve: number = body.coordinates[number]!;
      if (curve >= 0)
        from = Math.max(from, precedingKnot(motion.curves[curve]!, second));
    }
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

/** The beginning of the piece actually played just before this second. */
function precedingKnot(
  { times, repeats }: IAutoMovieStagedCurve,
  second: number,
): number {
  if (times[0]! >= second) return -Infinity;
  const { curveKnotSecond, locateCurvePiece } = AutoMovieGeometryCubicPieceOperations;
  const { pass, piece, outside } = locateCurvePiece(
    times,
    second,
    "left",
    repeats?.count ?? 1,
  );
  return curveKnotSecond(times, outside ? times.length - 1 : piece, pass);
}
