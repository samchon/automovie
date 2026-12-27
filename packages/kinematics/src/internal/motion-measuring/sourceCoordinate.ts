import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureSource } from "./IMeasureSource";
import { coordinateCubic } from "./coordinateCubic";
import { coordinateKnots } from "./coordinateKnots";
import { existenceEdges } from "./existenceEdges";
import { missingBody } from "./missingBody";
import { readCubicEvidence } from "./readCubicEvidence";
import { sourceCubics } from "./sourceCubics";

/** The value of a coordinate or the sum of a share, or a rate of it, exact at every second. */
export function sourceCoordinate(
  motion: IAutoMovieStagedMotion,
  use: IAutoMovieResolvedCoordinateUse,
  interval: IAutoMovieMotionInterval,
  order: 0 | 1 | 2,
  unit: AutoMovieStagingUnit,
  ranges?: IMeasureContext["ranges"],
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[use.body]!;
  const numbers: readonly number[] = [...use.coordinates];
  // One enclosure, its bounds and their crossings all start at the same
  // second. Keep only that restart. Existence is checked by each caller.
  let previous: number | undefined;
  let current: Float64Array | undefined;
  const sum = (second: number): Float64Array => {
    if (current !== undefined && Object.is(previous, second)) return current;
    // coordinateCubic owns its four numbers. Retain the addition to +0
    // even on a single coordinate, since it changes the sign of -0.
    const cubic: Float64Array = numbers.length === 0
      ? new Float64Array(4)
      : coordinateCubic(motion, body, numbers[0]!, second);
    for (let index: number = 0; index < 4; ++index) cubic[index] = 0 + cubic[index]!;
    for (let i: number = 1; i < numbers.length; ++i) {
      const next: Float64Array = coordinateCubic(motion, body, numbers[i]!, second);
      for (let index: number = 0; index < 4; ++index)
        cubic[index] = cubic[index]! + next[index]!;
    }
    previous = second;
    current = cubic;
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
    (second, until) => missingBody(body, second, "right", until) ?? sum(second),
    (second) => missingBody(body, second, "left") ?? left(second),
    ranges && numbers.length === 1 && use.shares === null
      ? (curve, start, seconds) => readCubicEvidence(
          ranges, use.body, numbers[0]!, order, unit, curve, start, seconds,
        )
      : undefined,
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
