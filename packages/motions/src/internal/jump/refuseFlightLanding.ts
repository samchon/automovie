import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function refuseFlightLanding(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: axis === "base" ? "base" : "reach",
    axis,
    value,
    reason,
    fix: "stage a keyed approach and a simultaneous landing onto level reachable footprints",
  });
}
