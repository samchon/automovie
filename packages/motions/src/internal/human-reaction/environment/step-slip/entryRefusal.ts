import {
  AutoMovieMotionHumanRefusal,
} from "../../../../law/AutoMovieMotionHumanRefusal";

export function entryRefusal(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "slip",
    value: null,
    reason,
    fix: "stage both soles at rest, or continue a shared tangential slide on the same plane",
  });
}
