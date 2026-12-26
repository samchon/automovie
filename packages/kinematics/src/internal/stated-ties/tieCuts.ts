import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { cubicLevels } from "../least-work/cubicLevels";
import { jointStretches } from "../least-work/jointStretches";
import { sumCubics } from "../least-work/sumCubics";
import type { IStatedTie } from "./IStatedTie";

/**
 * Isolate changes of a coordinate condition on the sum of its joint cubics. A reversal
 * between two crossings witnesses a release even when both endpoints are engaged.
 */
export function tieCuts(
  pieces: readonly IAutoMovieResolvedPieces[],
  { members }: IStatedTie,
  conditions: readonly IAutoMovieResolvedRig.ICondition[],
  interval: IAutoMovieMotionInterval,
): { readonly cuts: readonly number[]; readonly knots: ReadonlySet<number> } {
  const cuts: Set<number> = new Set();
  const knots: Set<number> = new Set();
  for (const { coordinate, least, most } of conditions) {
    const member = members[coordinate]!;
    if (member.type !== "coordinate") continue;
    const { body, coordinates } = member.use;
    const parts: readonly number[] = [...coordinates];
    const factors: readonly number[] = parts.map(() => 1);
    for (const { start, seconds, curves } of jointStretches(pieces, body, parts, interval)) {
      knots.add(start);
      knots.add(start + seconds);
      const cubic: Float64Array = sumCubics(curves, factors, 0);
      const first: number = Cubic.cubicValue(cubic, 0, 0);
      const last: number = Cubic.cubicValue(cubic, 0, seconds);
      let low: number = Math.min(first, last);
      let high: number = Math.max(first, last);
      for (const turn of Cubic.cubicTurns(cubic, 0, 0, seconds)) {
        cuts.add(start + turn);
        const value: number = Cubic.cubicValue(cubic, 0, turn);
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      for (const bound of new Set([least, most]))
        if (low <= bound && bound <= high)
          for (const offset of cubicLevels(cubic, seconds, bound)) cuts.add(start + offset);
    }
  }
  for (const knot of knots) cuts.add(knot);
  return {
    knots,
    cuts: [...cuts]
      .filter((second) => interval.start < second && second < interval.end)
      .sort((a, b) => a - b),
  };
}
