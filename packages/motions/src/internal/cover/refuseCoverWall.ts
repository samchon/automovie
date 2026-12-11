import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * The cover moves' affordance refusal of `value`, the parameter at path
 * `axis`, for `reason`.
 */
export function refuseCoverWall(
  axis: string,
  value: unknown,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage the performer against a fixed wall, window or door within reach",
  });
}
