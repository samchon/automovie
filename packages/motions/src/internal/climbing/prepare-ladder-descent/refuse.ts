import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Describe a missing material course or an incompatible entered stance. */
export function refuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: axis === "base" ? "base" : "affordance",
    axis,
    value,
    reason,
    fix: "enter on both grips and both footholds of a fixed ladder with enough material below",
  });
}
