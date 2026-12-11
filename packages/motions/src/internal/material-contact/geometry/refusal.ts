import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

export function refusal(
  kind: "affordance" | "base" | "parameter" | "reach",
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): HumanMotionAbort {
  return createHumanMotionAbort({ kind, axis, value, reason, fix });
}
