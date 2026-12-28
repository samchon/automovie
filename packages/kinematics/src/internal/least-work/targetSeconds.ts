import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { statementInterval } from "./statementInterval";

/**
 * List the seconds at which a statement states a target, rising: both ends of the time in
 * which it counts, every other moment that it names, and for a declared way its bends.
 */
export function targetSeconds(
  { schedule, wanted }: Pick<AutoMovieKinematicsBaseChecking.IProps, "schedule" | "wanted">,
  one: IAutoMovieResolvedStatement,
  number?: number,
): readonly number[] {
  const interval: IAutoMovieMotionInterval | null = statementInterval(
    one,
    schedule,
  );
  if (interval === null) return [];
  const { start, end } = interval;
  const declared: number[] = [start, end];
  for (const moment of one.moments) {
    const second: number = schedule.seconds[moment]!;
    if (second > start && second < end) declared.push(second);
  }
  const calculated: number[] = [];
  if (one.statement.type === "path" && number !== undefined) {
    const entry: AutoMovieKinematicsBaseChecking.IWanted | undefined = wanted.find(
      (item): boolean => item.statement === number && item.target === 0,
    );
    if (entry !== undefined) {
      if (entry.bends !== undefined) {
        for (const second of entry.bends)
          if (second > start && second < end) calculated.push(second);
      } else {
        for (const second of curveBends(entry.place, start, end))
          calculated.push(second);
        for (const second of curveBends(entry.attitude, start, end))
          calculated.push(second);
      }
    }
  }
  return distinctSeconds([...declared, ...calculated]);
}

/**
 * Interior knots of a wanted curve where velocity jumps or comes to rest at a corner.
 */
function curveBends(
  curve: IAutoMovieStagedCurve | null,
  start: number,
  end: number,
): readonly number[] {
  if (curve === null || curve.times.length < 3) return [];
  const { times, coefficients, width } = curve;
  const bends: number[] = [];
  for (let knot: number = 1; knot < times.length - 1; ++knot) {
    const second: number = times[knot]!;
    if (second <= start || second >= end) continue;
    const prevSpan: number = second - times[knot - 1]!;
    let leftSpeedSq: number = 0;
    let rightSpeedSq: number = 0;
    let jumpSq: number = 0;
    let leftAccSq: number = 0;
    let rightAccSq: number = 0;
    for (let c: number = 0; c < width; ++c) {
      const leftOffset: number = 4 * ((knot - 1) * width + c);
      const rightOffset: number = 4 * (knot * width + c);
      const vL: number = AutoMovieGeometryCubicPieceOperations.cubicRate(
        coefficients,
        leftOffset,
        prevSpan,
      );
      const vR: number = AutoMovieGeometryCubicPieceOperations.cubicRate(
        coefficients,
        rightOffset,
        0,
      );
      const aL: number = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(
        coefficients,
        leftOffset,
        prevSpan,
      );
      const aR: number = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(
        coefficients,
        rightOffset,
        0,
      );
      const dv: number = vR - vL;
      leftSpeedSq += vL * vL;
      rightSpeedSq += vR * vR;
      jumpSq += dv * dv;
      leftAccSq += aL * aL;
      rightAccSq += aR * aR;
    }
    if (
      jumpSq > BEND_TOLERANCE_SQ ||
      (leftSpeedSq <= BEND_TOLERANCE_SQ &&
        rightSpeedSq <= BEND_TOLERANCE_SQ &&
        (leftAccSq > BEND_TOLERANCE_SQ || rightAccSq > BEND_TOLERANCE_SQ))
    )
      bends.push(second);
  }
  return bends;
}

const BEND_TOLERANCE_SQ = 1e-12;
