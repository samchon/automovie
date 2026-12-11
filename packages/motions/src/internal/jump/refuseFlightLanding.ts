import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function refuseFlightLanding(axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: axis === "base" ? "base" : "reach",
    axis,
    value,
    reason,
    fix: "stage a keyed approach and a simultaneous landing onto level reachable footprints",
  });
}
