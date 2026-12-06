import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function seatedLeapNoFlight(height: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "seat",
    value: height,
    reason: "the seat release does not produce a descending flight to the world floor",
    fix: "stage the seated root above its touchdown height or give it an upward push from the floor",
  });
}
