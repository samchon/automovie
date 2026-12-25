import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/**
 * Whether an interval holds at a second as seen from one side: from the right its begin
 * belongs to it and its end does not, from the left the other way round. One without
 * length is seen from the right.
 */
export function holdsAt(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  side: AutoMovieCompilerSide,
): boolean {
  if (start === end) return side === "right" && start === second;
  return side === "left"
    ? start < second && second <= end
    : start <= second && second < end;
}
