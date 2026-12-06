import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refusal for a clock with no room to reach the opening before the pass. */
export function refuseHumanThreadTimes(
  opening: number,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "times",
    value: opening,
    reason: "the clock leaves no ordered approach and passage",
    fix: "leave enough time to reach the opening before crossing and clear it before the end",
  });
}
