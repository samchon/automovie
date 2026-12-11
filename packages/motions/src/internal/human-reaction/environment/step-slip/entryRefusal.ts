import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

export function entryRefusal(reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "base",
    axis: "slip",
    value: null,
    reason,
    fix: "stage both soles at rest, or continue a shared tangential slide on the same plane",
  });
}
