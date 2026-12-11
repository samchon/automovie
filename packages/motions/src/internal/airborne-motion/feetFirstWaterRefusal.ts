import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function feetFirstWaterRefusal(kind: "base" | "parameter" | "reach" | "affordance", axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind,
    axis,
    value,
    reason,
    fix: "stage a dry level launch and a direct feet-first shape over a patch that contains its entry and stop",
  });
}
