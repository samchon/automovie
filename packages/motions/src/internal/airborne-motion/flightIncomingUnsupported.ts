import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function flightIncomingUnsupported(time: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "time",
    value: time,
    reason: "the splice has no displayed incoming interval or occurrence entry",
    fix: "end an incoming motion at the splice, or use the occurrence entry",
  });
}
