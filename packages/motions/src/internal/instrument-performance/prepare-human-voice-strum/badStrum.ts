import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Name the exact authored envelope whose action clock cannot be placed. */
export function badStrum(axis: string, value: number | readonly number[], reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "place distinct strum boundaries around all its crossings on the passage clock",
  });
}
