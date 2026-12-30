import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IRelationShareRow } from "../solve-order/IRelationShareRow";
import type { ICurvePart } from "./ICurvePart";
import type { IPreparedRelations } from "./IPreparedRelations";
import { bindLead } from "./bindLead";
import { holdValue } from "./holdValue";
import { joinCurves } from "./joinCurves";
import { spanOf } from "./spanOf";
import { writeLead } from "./writeLead";

/**
 * Find each relation that comes before the motion ends, with its time and who leads in it.
 *
 * It rests on names and seconds alone, so every movement at these seconds has the same ones.
 *
 * @param motion The time of the motion.
 * @param shares The share of each relation of each phase.
 */
export function prepareRelations(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  motion: IAutoMovieMotionInterval,
  shares: readonly (readonly IRelationShareRow[])[],
): IPreparedRelations {
  const numbers: Int32Array = new Int32Array(staging.statements.length).fill(-1);
  const live: {
    readonly statement: number;
    readonly interval: IAutoMovieMotionInterval;
    readonly parts: ICurvePart[];
    bound?: ReturnType<typeof bindLead>;
    fallback?: number;
  }[] = [];
  for (const [statement, one] of staging.statements.entries()) {
    if (one.statement.type !== "relation") continue;
    const interval = spanOf(schedule, one.from, one.to, one.cuts, motion.end);
    if (!interval) continue;
    numbers[statement] = live.length;
    live.push({ statement, interval, parts: [] });
  }
  const never: Set<number> = new Set();
  schedule.phases.forEach(({ interval }, phase) => {
    if (interval.start >= motion.end && interval.start > motion.start) return;
    for (const { relation, share } of shares[phase]!) {
      const entry = live[numbers[relation]!];
      if (!entry) continue;
      if (entry.bound === undefined && share && typeof share === "object" && "keys" in share)
        entry.bound = bindLead(staging.statements[relation]!, share, schedule.seconds);
      const curve: IAutoMovieStagedCurve | null = writeLead(
        schedule,
        staging.statements[relation]!,
        share,
        interval,
        entry.bound,
      );
      if (!curve) {
        never.add(relation);
        entry.fallback ??= share && typeof share === "object" && "keys" in share
          ? (share.keys[0]?.value ?? 0)
          : 0;
      }
      entry.parts.push({
        interval,
        curve: curve ?? holdValue("scalar", [entry.fallback!], interval),
      });
    }
  });
  const written: IPreparedRelations["written"][number][] = [];
  for (const { statement, interval, parts } of live) {
    const lead: IAutoMovieStagedCurve = joinCurves(parts);
    const whole: boolean = lead.coefficients.every(
      (one, index) => one === (index % 4 === 0 ? 1 : 0),
    );
    written.push({ statement, interval, lead: whole ? null : lead });
  }
  return { never, numbers, written };
}
