import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function flightBounceBedRefusal(reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "bed",
    value: null,
    reason,
    fix: "name a separately placed movable rigid bed",
  });
}
