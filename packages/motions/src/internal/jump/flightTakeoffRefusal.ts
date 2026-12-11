import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function flightTakeoffRefusal(axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: axis === "base" ? "base" : "parameter",
    axis,
    value,
    reason,
    fix: "stage the requested still ground support and author a reachable push",
  });
}
