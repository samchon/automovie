import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function meetingBearingRefusal(kind: AutoMovieMotionHumanRefusal["kind"], axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind,
    axis,
    value,
    reason,
    fix: "stage the contacting regions on opposed material surfaces and keep their relative pose fixed",
  });
}
