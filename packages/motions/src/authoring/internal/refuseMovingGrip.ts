import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Refuse a moving arrival whose site or trajectory cannot carry its tangent. */
export function refuseMovingGrip(value: number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "arrive",
    value,
    reason,
    fix: "give a movable prop's translating grip time to brake, or use a still contact",
  });
}
