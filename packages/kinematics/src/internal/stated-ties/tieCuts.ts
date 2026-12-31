import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { cubicLevels } from "../least-work/cubicLevels";
import { cutJoints } from "../least-work/cutJoints";
import { sumCubics } from "../least-work/sumCubics";
import type { IStatedTie } from "./IStatedTie";
import { catchTurns } from "./catchTurns";

/**
 * Isolate changes of a coordinate condition on the sum of its joint cubics. A reversal
 * between two crossings witnesses a release even when both endpoints are engaged.
 *
 * @param until Last second of a solver query. Keep the whole cubic containing it, so the
 *   earlier crossings are exactly the same as in a report that reads the entire interval.
 */
export function tieCuts(
  pieces: readonly IAutoMovieResolvedPieces[],
  tie: IStatedTie,
  conditions: readonly IAutoMovieResolvedRig.ICondition[],
  interval: IAutoMovieMotionInterval,
  until?: number,
): {
  readonly cuts: readonly number[];
  readonly knots: ReadonlySet<number>;
  readonly pawl: IAutoMovieResolvedRig.ISum | null;
} {
  const { members, rig } = tie;
  const cuts: Set<number> = new Set();
  const knots: Set<number> = new Set();
  for (const { coordinate, least, most } of conditions) {
    const member = members[coordinate]!;
    if (member.type !== "coordinate") continue;
    const { body, coordinates } = member.use;
    const parts: readonly number[] = [...coordinates];
    const factors: readonly number[] = parts.map(() => 1);
    for (const part of cutJoints(pieces, body, parts, interval)) {
      if (until !== undefined && part.start >= until) continue;
      const { start, seconds, curves } = part.read();
      knots.add(start);
      knots.add(start + seconds);
      const cubic: Float64Array = sumCubics(curves, factors, 0);
      const first: number = AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, 0);
      const last: number = AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, seconds);
      let low: number = Math.min(first, last);
      let high: number = Math.max(first, last);
      for (const turn of AutoMovieGeometryCubicPieceOperations.cubicTurns(cubic, 0, 0, seconds)) {
        cuts.add(start + turn);
        const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, turn);
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      for (const bound of new Set([least, most]))
        if (low <= bound && bound <= high)
          for (const offset of cubicLevels(cubic, seconds, bound))
            cuts.add(start + offset);
    }
  }
  const law = rig.couplings[0]!;
  const pawl = law.type === "sum" && law.oneWay !== undefined &&
    law.tables === undefined && law.times === undefined &&
    members.every((member) => member.type === "coordinate") ? law : null;
  if (pawl !== null)
    catchTurns(pieces, tie, pawl, interval, until ?? interval.end, knots, cuts);
  for (const knot of knots) cuts.add(knot);
  return {
    pawl,
    knots,
    cuts: [...cuts]
      .filter((second) => interval.start < second && second < interval.end)
      .sort((a, b) => a - b),
  };
}
