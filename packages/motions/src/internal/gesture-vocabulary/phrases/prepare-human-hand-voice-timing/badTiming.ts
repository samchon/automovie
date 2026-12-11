import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/** Diagnose a note's unusable authored contact times. */
export function badTiming(axis: string, value: number[], reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "give ordered times in passage seconds and match the timing to the instrument",
  });
}
