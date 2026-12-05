import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refusal for a clock with no room to reach the opening before the pass. */
function threadTimes(opening: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "times",
    value: opening,
    reason: "the clock leaves no ordered approach and passage",
    fix: "leave enough time to reach the opening before crossing and clear it before the end",
  });
}

export { threadTimes as refuseHumanThreadTimes };
