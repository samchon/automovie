import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function flightTakeoffRefusal(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: axis === "base" ? "base" : "parameter",
    axis,
    value,
    reason,
    fix: "stage the requested still ground support and author a reachable push",
  });
}
