import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Require room for preparation, transfer, and completion on the authored clock. */
export function admitSeatTransitionTimes(
  first: number,
  second: number,
  end: number,
): void {
  if (0 < first && first < second && second < end) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "at",
    value: [first, second],
    reason: "both transition instants must be strictly ordered inside the action",
    fix: "leave positive time before, between and after the two instants",
  });
}
