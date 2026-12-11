import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

export function planeRefusal(reason: string, value: unknown): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "ground",
    value,
    reason,
    fix: "give a single upward plane supporting both soles",
  });
}
