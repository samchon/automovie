import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** A missing or physically incompatible working site. */
export function fastenAffordance(axis: string, value: unknown, reason: string, fix: string): never {
  throw createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix,
  });
}
