import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Name the option that prevents a lateral shuffle. */
export function refuse(axis: string, value: unknown, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: `the lateral shuffle cannot use ${axis} as given`,
    fix,
  });
}
