import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function flightImpactRefusal(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: axis === "target" ? "reach" : "parameter",
    axis,
    value,
    reason,
    fix: "author a velocity-only animated launch and a descending two-foot touchdown on a horizontal plane",
  });
}
