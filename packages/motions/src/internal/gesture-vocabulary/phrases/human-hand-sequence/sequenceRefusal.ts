import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/** A parameter refusal of a hand sequence. */
export function sequenceRefusal(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
