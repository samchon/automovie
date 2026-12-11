import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** The reach refusal of a one-foot support. */
export function oneFootReachRefusal(
  axis: string,
  value: unknown,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "stage the incoming flight over a reachable flat strike and clear the free leg",
  });
}
