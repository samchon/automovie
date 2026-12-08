import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function feetFirstImmersionUnreachable(value: unknown): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "water",
    value,
    reason: "the leading foot needs a representable descending water crossing",
    fix: "place the launch and water so the foot crosses on the descending path",
  });
}
