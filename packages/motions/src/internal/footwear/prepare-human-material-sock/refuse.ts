import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Refuse a sock passage the staged cloth or cues do not admit. */
export function refuse(axis: string, value: string | number, reason: string): never {
  throw createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a clear sock chamber with a separately held cuff",
  });
}
