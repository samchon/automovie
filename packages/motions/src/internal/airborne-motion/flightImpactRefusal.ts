import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function flightImpactRefusal(axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: axis === "target" ? "reach" : "parameter",
    axis,
    value,
    reason,
    fix: "author a velocity-only animated launch and a descending two-foot touchdown on a horizontal plane",
  });
}
