import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function movingMeetingBearingRefusal(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis,
    value,
    reason,
    fix: "give both complete unplanted bases fixed joints and the same prepared world translation over the placed hold",
  });
}
