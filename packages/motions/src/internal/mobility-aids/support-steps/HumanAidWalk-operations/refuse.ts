import { createHumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Name the aid or route setting that prevents motion.
 */
export function refuse(axis: string, value: unknown, reason: string): never {
  throw createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "place the declared aid on the floor, with reachable grips and stations",
  });
}
