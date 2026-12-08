import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse a glove whose stalls do not admit the displayed digits. */
export function refuse(value: string | number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "opening",
    value,
    reason,
    fix: "stage five unobstructed stalls on the displayed digits' passage",
  });
}
