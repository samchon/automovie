import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Refuse dive shapes that cannot line up before the water crossing. */
export function refuse(axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "give reachable direct dive shapes that line up in dry air before the measured crossing",
  });
}
