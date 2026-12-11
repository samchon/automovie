import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * A rope course's refusal from its positional fields.
 */
export function ropeCourseRefusal(
  kind: Parameters<typeof createHumanMotionAbort>[0]["kind"],
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): HumanMotionAbort {
  return createHumanMotionAbort({ kind, axis, value, reason, fix });
}
