import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IRelationShareRow } from "../solve-order/IRelationShareRow";
import type { ICurvePart } from "./ICurvePart";
import type { IPreparedRelations } from "./IPreparedRelations";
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
  const leads: readonly ICurvePart[][] = staging.statements.map(() => []);
  const never: Set<number> = new Set();
  schedule.phases.forEach(({ interval }, phase) => {
    if (interval.start >= motion.end && interval.start > motion.start) return;
    for (const { relation, share } of shares[phase]!) {
      const curve: IAutoMovieStagedCurve | null = writeLead(
        schedule,
        staging.statements[relation]!,
        share,
        interval,
      );
      if (!curve) never.add(relation);
      const first: number = share !== null && typeof share === "object" && "keys" in share
        ? (share.keys[0]?.value ?? 0)
        : 0;
      leads[relation]!.push({
        interval,
        curve: curve ?? holdValue("scalar", [first], interval),
      });
    }
  });
  const numbers: Int32Array = new Int32Array(staging.statements.length).fill(
    -1,
  );
  const written: IPreparedRelations["written"][number][] = [];
  for (
    const [statement, { statement: { type }, from, to, cuts }] of
    staging.statements.entries()
  ) {
    const interval: IAutoMovieMotionInterval | null = type === "relation"
      ? spanOf(schedule, from, to, cuts, motion.end)
      : null;
    if (!interval) continue;
    numbers[statement] = written.length;
    const lead: IAutoMovieStagedCurve = joinCurves(leads[statement]!);
    const whole: boolean = lead.coefficients.every(
      (one, index) => one === (index % 4 === 0 ? 1 : 0),
    );
    written.push({ statement, interval, lead: whole ? null : lead });
  }
  return { never, numbers, written };
}
