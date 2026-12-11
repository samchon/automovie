import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Describe a missing material course or an incompatible entered stance. */
export function refuse(axis: string, value: unknown, reason: string): never {
  throw createHumanMotionAbort({
    kind: axis === "base" ? "base" : "affordance",
    axis,
    value,
    reason,
    fix: "enter on both grips and both footholds of a fixed ladder with enough material below",
  });
}
