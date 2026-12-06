import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse a sock passage the staged cloth or cues do not admit. */
export function refuse(axis: string, value: string | number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a clear sock chamber with a separately held cuff",
  });
}
