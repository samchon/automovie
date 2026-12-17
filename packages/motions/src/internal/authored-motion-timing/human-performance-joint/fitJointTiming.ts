import type { IAutoMovieMotionJointTiming } from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { MOTION_TIME_RESOLUTION } from "../MOTION_TIME_RESOLUTION";
import type { agreeMotionJointTiming } from "../agreeMotionJointTiming";

/** Check each role against the remaining phase time on placement and settlement. */
export function fitJointTiming(
  record: IAutoMovieMotionJointTiming,
  subject: string,
  act: string,
  start: number,
  needs: readonly IAutoMovieMotionJointTiming.INeed[],
): ReturnType<typeof agreeMotionJointTiming> {
  let last = -1;
  let unordered = false;
  for (const need of needs) {
    const index = record.phases.findIndex((item) => item.name === need.name);
    const phase = record.phases[index];
    if (phase === undefined)
      return refuseHumanMotion({
        performer: subject,
        act,
        kind: "parameter",
        axis: "needs",
        value: need.name,
        feasible: { kind: "alternatives", values: record.phases.map((item) => item.name) },
        reason: `${subject} asks for phase "${need.name}" outside the agreed phases of ${act}`,
        fix: "declare that phase before agreement or use an agreed phase name",
      }, start);
    if (!Number.isFinite(need.least) || need.least < 0)
      return refuseHumanMotion({
        performer: subject,
        act,
        kind: "parameter",
        axis: "needs",
        value: need.least,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
        reason: `${subject} must state a finite nonnegative duration for an agreed phase of ${act}`,
        fix: "supply each duration in seconds",
      }, start);
    const from: number = Math.max(phase.start, start);
    if (index <= last) unordered = true;
    last = index;
    const given: number = Math.max(0, phase.end - from);
    if (need.least > given + MOTION_TIME_RESOLUTION)
      return refuseHumanMotion({
        performer: subject,
        act,
        kind: "participant",
        axis: "roles",
        value: subject,
        feasible: { kind: "range", minimum: 0, maximum: given, unit: "s" },
        reason: `${subject} needs ${need.least.toFixed(3)} s for the ${act}'s phase "${phase.name}", and the timing its partner agreed gives it ${given.toFixed(3)} s, to ${phase.end.toFixed(3)} s`,
        fix: "measure this role's needs before agreement or shorten what it does in that phase",
      }, from);
    for (const { left, right } of need.blocked ?? [])
      if (
        given > left + MOTION_TIME_RESOLUTION &&
        given < (right ?? Infinity) - MOTION_TIME_RESOLUTION
      )
        return refuseHumanMotion({
          performer: subject,
          act,
          kind: "participant",
          axis: "roles",
          value: subject,
          feasible: { kind: "range", minimum: need.least, maximum: left, unit: "s" },
          reason: `${subject} cannot take ${given.toFixed(3)} s for the ${act}'s phase "${phase.name}", which its partner agreed: ${right === null ? `it can take at most ${left.toFixed(3)} s` : `no length between ${left.toFixed(3)} s and ${right.toFixed(3)} s is possible`}`,
          fix: "measure this role's needs before agreement so the phase avoids the gap",
        }, from);
  }
  if (unordered)
    return refuseHumanMotion({
      performer: subject,
      act,
      kind: "parameter",
      axis: "needs",
      value: needs.map((need) => need.name),
      feasible: { kind: "alternatives", values: record.phases.map((item) => item.name) },
      reason: `${subject} repeats a phase or lists phases outside the agreed order of ${act}`,
      fix: "list each required phase once in the agreed order",
    }, start);
  return { success: true, value: record };
}
