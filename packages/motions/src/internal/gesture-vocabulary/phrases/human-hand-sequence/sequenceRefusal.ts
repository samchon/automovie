import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** A parameter refusal of a hand sequence. */
export function sequenceRefusal(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
