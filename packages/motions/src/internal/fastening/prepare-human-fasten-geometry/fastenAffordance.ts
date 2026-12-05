import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** A missing or physically incompatible working site. */
export function fastenAffordance(axis: string, value: unknown, reason: string, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix,
  });
}
