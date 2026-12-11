import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * The jump's refusal.
 */
export function refusal(
  axis: string,
  value: unknown,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "deploy higher or jump from higher",
  });
}
