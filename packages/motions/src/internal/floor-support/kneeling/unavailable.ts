import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

export function unavailable(reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "rise",
    value: true,
    reason,
    fix: "enter a stationary reverse-lunge half kneel with free hands and the requested knee bearing",
  });
}
