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
import { joinCurves } from "./joinCurves";
import { spanOf } from "./spanOf";
import { writeLead } from "./writeLead";

/**
 * Write each relation that comes, with its time and who leads in it.
 *
 * @todo Write the curves of its force, its moment and its point of touch from the
 *   movement of the common masses. Until then each of them has the number -1, which says
 *   that it was not computed.
 * @returns The relations, and the number of each statement among them, -1 for others.
 */
export function writeRelations(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  list: CurveList,
  instants: InstantList,
  report: ReportFinding,
): { readonly relations: readonly IAutoMovieStagedRelation[]; readonly numbers: Int32Array } {
  const leads: readonly ICurvePart[][] = staging.statements.map(() => []);
  const refused: Set<number> = new Set();
  schedule.phases.forEach(({ interval }, phase) => {
    for (const { relation, share } of relationShares(staging, schedule, phase)) {
      const curve: IAutoMovieStagedCurve | null = writeLead(schedule, share, interval);
      if (curve) leads[relation]!.push({ interval, curve });
      else refused.add(relation);
    }
  });
  for (const number of refused)
    report({
      kind: "unsupported", segments: ["statements", number, "lead"], value: null, expected: "A share that is a number, or none",
      reason: "A share that is stated as a curve cannot be written yet.", fix: "State it as a number, or leave it to the rules.",
    });
  const numbers: Int32Array = new Int32Array(staging.statements.length).fill(-1);
  const relations: IAutoMovieStagedRelation[] = [];
  for (const [number, { statement, address, from, to, cuts, frames }] of staging.statements.entries()) {
    const interval: IAutoMovieMotionInterval | null = statement.type === "relation" ? spanOf(schedule, from, to, cuts) : null;
    if (!interval || refused.has(number)) continue;
    numbers[number] = relations.length;
    const lead: IAutoMovieStagedCurve = joinCurves(leads[number]!);
    const whole: boolean = lead.coefficients.every((one, index) => one === (index % 4 === 0 ? 1 : 0));
    relations.push({
      statement: address, interval, a: instants.number(frames[0]!), b: instants.number(frames[1]!),
      lead: whole ? -1 : list.add(lead), point: -1, force: -1, moment: -1,
    });
  }
  return { relations, numbers };
}
