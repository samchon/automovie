import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function seatedLeapNoFlight(height: number): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "seat",
    value: height,
    reason: "the seat release does not produce a descending flight to the world floor",
    fix: "stage the seated root above its touchdown height or give it an upward push from the floor",
  });
}
