import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
} from "@automovie/interface";

import type { AutoMovieKinematicsValueOrder } from "../../services/AutoMovieKinematicsValueOrder";
import { prepareWays } from "../staging-reading/prepareWays";
import type { IKeptUse } from "./IKeptUse";
import { decidingStatements } from "./decidingStatements";
import { holdsWhatItHas } from "./holdsWhatItHas";
import { keptUnknowns } from "./keptUnknowns";
import { listTimes } from "./listTimes";
import { prepareOrder } from "./prepareOrder";

/**
 * List every value that a statement keeps from a moment, with the statements that decide it.
 *
 * A frame that stays where it is at the begin or the end of its own statement is what this
 * statement would hold, so the statement does not decide it. One that keeps a direction
 * still holds the others at that moment, and decides with them. A relation that every pose
 * of the moment meets decides no value of it, neither its own nor one of another statement.
 */
export function listKeptUses(
  { staging, schedule, reads }: AutoMovieKinematicsValueOrder.IProps,
): readonly IKeptUse[] {
  const { seconds } = schedule;
  const { roots } = reads;
  const ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []);
  const intervals: readonly (IAutoMovieMotionInterval | null)[] = listTimes(
    staging,
    schedule,
  );
  const order: ReturnType<typeof prepareOrder> = prepareOrder(staging, reads);
  const activeBySecond: Map<number, readonly number[]> = new Map();
  const activeAt = (second: number): readonly number[] => {
    let list = activeBySecond.get(second);
    if (list === undefined) {
      const found: number[] = [];
      for (let one: number = 0; one < intervals.length; ++one) {
        const interval: IAutoMovieMotionInterval | null = intervals[one]!;
        if (
          interval === null ||
          second < interval.start ||
          second > interval.end
        )
          continue;
        if (
          !holdsWhatItHas(
            staging.statements[one]!,
            reads.statements[one]!.values,
            staging.staging.tolerance,
            seconds,
            second,
          )
        )
          found.push(one);
      }
      list = found;
      activeBySecond.set(second, list);
    }
    return list;
  };
  return reads.statements.flatMap(
    ({ values }, statement: number): readonly IKeptUse[] => {
      const own: IAutoMovieMotionInterval | null = intervals[statement]!;
      if (own === null) return [];
      return values.map(
        (value: IAutoMovieResolvedReads.IValue, index: number): IKeptUse => {
          const second: number = seconds[value.moment]!;
          const base: readonly number[] = activeAt(second);
          const skipSelf: boolean =
            value.of.type !== "direction" &&
            (second === own.start || second === own.end);
          const active: readonly number[] = skipSelf
            ? base.filter((one: number): boolean => one !== statement)
            : base;
          return {
            statement,
            value: index,
            moment: value.moment,
            statements: decidingStatements(
              staging,
              roots,
              reads,
              order,
              active,
              keptUnknowns(staging, roots, ways, reads, statement, value),
            ),
          };
        },
      );
    },
  );
}
