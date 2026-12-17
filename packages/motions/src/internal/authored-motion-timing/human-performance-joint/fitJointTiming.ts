import type { IAutoMovieMotionJointTiming } from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { agreeMotionJointTiming } from "../agreeMotionJointTiming";

/** Check each role against the remaining phase time on placement and settlement. */
export function fitJointTiming(
  record: IAutoMovieMotionJointTiming,
  subject: string,
  act: string,
  start: number,
  needs: readonly IAutoMovieMotionJointTiming.INeed[],
): ReturnType<typeof agreeMotionJointTiming> {
  for (const need of needs) {
    const phase = record.phases.find((item) => item.name === need.name);
    if (phase === undefined || !Number.isFinite(need.least) || need.least < 0)
      return refuseHumanMotion({
        performer: subject,
        act,
        kind: "parameter",
        axis: "needs",
        value: need.name,
        reason: `${subject} must state a finite nonnegative duration for an agreed phase of ${act}`,
        fix: "use the agreed phase names and supply their durations in seconds",
      }, start);
    const from: number = Math.max(phase.start, start);
    const given: number = Math.max(0, phase.end - from);
    if (need.least > given + 1e-9)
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
  }
  return { success: true, value: record };
}
