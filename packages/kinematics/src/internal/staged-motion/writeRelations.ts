import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import { relationShares } from "../solve-order/relationShares";
import type { CurveList } from "./CurveList";
import type { ICurvePart } from "./ICurvePart";
import type { InstantList } from "./InstantList";
import type { ReportFinding } from "./ReportFinding";
import { holdValue } from "./holdValue";
import { joinCurves } from "./joinCurves";
import { spanOf } from "./spanOf";
import { writeLead } from "./writeLead";

/**
 * Write each relation that comes before the motion ends, with its time and who leads in it.
 *
 * A stated share of which no key ever comes is told and keeps the value of its first key.
 * What it bears is written when the bodies can be placed, so its force, its moment and its
 * point have the number -1 here.
 *
 * @param motion The time of the motion.
 * @returns The relations, and the number of each statement among them, -1 for others.
 */
export function writeRelations(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  motion: IAutoMovieMotionInterval,
  list: CurveList,
  instants: InstantList,
  report: ReportFinding,
): { readonly relations: readonly IAutoMovieStagedRelation[]; readonly numbers: Int32Array } {
  const leads: readonly ICurvePart[][] = staging.statements.map(() => []);
  const never: Set<number> = new Set();
  schedule.phases.forEach(({ interval }, phase) => {
    if (interval.start >= motion.end && interval.start > motion.start) return;
    for (const { relation, share } of relationShares(staging, schedule, phase)) {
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
  for (const number of never)
    report({
      kind: "missing", segments: ["statements", number, "lead", "keys"], value: null, expected: "A key whose moment comes",
      reason: "The share is stated as a curve, and none of its keys has a second, so it keeps the value of the first one.", fix: "State the share at a moment that comes, or as a number.",
    });
  const numbers: Int32Array = new Int32Array(staging.statements.length).fill(
    -1,
  );
  const relations: IAutoMovieStagedRelation[] = [];
  for (
    const [number, { statement, address, from, to, cuts, frames }] of
    staging.statements.entries()
  ) {
    const interval: IAutoMovieMotionInterval | null = statement.type === "relation"
      ? spanOf(schedule, from, to, cuts, motion.end)
      : null;
    if (!interval) continue;
    numbers[number] = relations.length;
    const lead: IAutoMovieStagedCurve = joinCurves(leads[number]!);
    const whole: boolean = lead.coefficients.every(
      (one, index) => one === (index % 4 === 0 ? 1 : 0),
    );
    relations.push({
      statement: address,
      interval,
      a: instants.number(frames[0]!),
      b: instants.number(frames[1]!),
      lead: whole ? -1 : list.add(lead),
      point: -1,
      force: -1,
      moment: -1,
    });
  }
  return { relations, numbers };
}
