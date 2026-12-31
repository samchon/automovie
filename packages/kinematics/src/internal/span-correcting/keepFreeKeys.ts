import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { splitCurve } from "../curve-writing/splitCurve";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Return a free coordinate to its base between contacts.
 *
 * Keep the solved ends and their one-sided rates. An explicit fade owns
 * its whole transition. Only the coordinate that names a key returns there.
 *
 * @reference Kovar, Schreiner and Gleicher, SCA 2002, section 4,
 *   https://doi.org/10.1145/545261.545277 (zero-rate displacement fades).
 */
export function keepFreeKeys(
  { staging, schedule, reads }: ITimed,
  part: IAutoMovieResolvedPieces,
): IAutoMovieResolvedPieces {
  const { body, coordinates } = part;
  const { rig } = staging.bodies[body]!;
  const keys = new Map<number, Map<number, boolean>>();
  const named: Set<number> = new Set();
  for (const [axis, curve] of coordinates.entries()) {
    if (curve === null) continue;
    for (const number of reads.bodies[body]!.coordinates[axis]!) {
      const one: IAutoMovieResolvedStatement = staging.statements[number]!;
      const { statement } = one;
      if (
        statement.type !== "base" ||
        named.has(number) ||
        one.bodies[0] !== body
      )
        continue;
      named.add(number);
      if (
        statement.pace.type !== "keyed" ||
        statement.correction?.fade !== undefined
      )
        continue;
      const span: IAutoMovieMotionInterval | null = statementInterval(
        one,
        schedule,
      );
      if (span === null) continue;
      // The two bounds precede the moments of the coordinate keys.
      let use: number = 0;
      for (const [index, key] of statement.keys.entries()) {
        const at: number = schedule.seconds[one.moments[index + 2]!]!;
        const first: number = use;
        use += key.values.length;
        if (
          span.start <= at &&
          at <= span.end &&
          part.interval.start < at &&
          at < part.interval.end
        )
          for (let i: number = first; i < use; ++i)
            for (const coordinate of one.coordinates[i]!.coordinates) {
              if (coordinates[coordinate] === null) continue;
              const times = keys.get(coordinate) ?? new Map<number, boolean>();
              times.set(
                at,
                times.get(at) === true || key.values[i - first]!.rate !== undefined,
              );
              keys.set(coordinate, times);
            }
      }
    }
  }
  if (keys.size === 0) return part;
  const tied: ReadonlySet<number> = new Set(
    rig.couplings.flatMap((one) => couplingCoordinates(rig, one)),
  );
  let changed: (IAutoMovieStagedCurve | null)[] | undefined;
  for (const [axis, times] of keys) {
    if (tied.has(axis)) continue;
    const curve: IAutoMovieStagedCurve = coordinates[axis]!;
    const held: IAutoMovieMotionInterval[] = [];
    let contact: boolean = false;
    for (const number of reads.bodies[body]!.coordinates[axis]!) {
      const one: IAutoMovieResolvedStatement = staging.statements[number]!;
      const { statement } = one;
      if (statement.type === "base" || statement.type === "condition") continue;
      const span: IAutoMovieMotionInterval | null = statementInterval(
        one,
        schedule,
      );
      if (span === null) continue;
      if (statement.type === "relation") {
        const start = span.start - (statement.begin?.over ?? 0);
        const end = span.end + (statement.end?.over ?? 0);
        if (end < part.interval.start || start > part.interval.end) continue;
        contact = true;
        held.push({ start, end });
      } else held.push(span);
    }
    if (!contact) continue;
    const tolerance: number = coordinateTolerance(
      rig,
      axis,
      staging.staging.tolerance,
    );
    const returns: Set<number> = new Set<number>();
    for (const [at, statedRate] of times) {
      const { piece } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, at, "right");
      const start: number = curve.times[piece]!;
      const end: number = curve.times[piece + 1]!;
      if (
        start < at && at < end &&
        !held.some((one) => one.start < end && one.end > start) &&
        // A stated rate is independent of the value tolerance. A
        // correction that crosses zero can still change that rate.
        (Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(curve.coefficients, 4 * piece, at - start)) > tolerance ||
          (statedRate &&
            AutoMovieGeometryCubicPieceOperations.cubicRate(curve.coefficients, 4 * piece, at - start) !== 0))
      )
        returns.add(at);
    }
    if (returns.size === 0) continue;
    const split: IAutoMovieStagedCurve = splitCurve(curve, returns);
    const { coefficients } = split;
    for (let i: number = 0; i + 1 < split.times.length; ++i) {
      const start: number = split.times[i]!;
      const end: number = split.times[i + 1]!;
      const from: boolean = returns.has(start);
      const to: boolean = returns.has(end);
      if (!from && !to) continue;
      const offset: number = 4 * i;
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        offset,
        end - start,
        from ? 0 : coefficients[offset]!,
        from ? 0 : coefficients[offset + 1]!,
        to ? 0 : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, end - start),
        to ? 0 : AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, end - start),
      );
    }
    changed ??= [...coordinates];
    changed[axis] = split;
  }
  return changed === undefined ? part : { ...part, coordinates: changed };
}
