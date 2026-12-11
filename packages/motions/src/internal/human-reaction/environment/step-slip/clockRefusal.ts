import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

export function clockRefusal(reason: string, value: number): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis: "end",
    value,
    reason,
    fix: "give the slip a finite action clock and place a continuation directly after its predecessor",
  });
}
