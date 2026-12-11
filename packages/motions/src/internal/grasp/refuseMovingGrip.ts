import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Refuse a moving arrival whose site or trajectory cannot carry its tangent. */
export function refuseMovingGrip(value: number, reason: string): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis: "arrive",
    value,
    reason,
    fix: "give a movable prop's translating grip time to brake, or use a still contact",
  });
}
