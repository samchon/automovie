import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** Diagnose a note's unusable authored contact times. */
export function badTiming(axis: string, value: number[], reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "give ordered times in passage seconds and match the timing to the instrument",
  });
}
