import {
  AutoMovieMotionHumanRefusal,
} from "../../../../law/AutoMovieMotionHumanRefusal";

export function planeRefusal(reason: string, value: unknown): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "ground",
    value,
    reason,
    fix: "give a single upward plane supporting both soles",
  });
}
