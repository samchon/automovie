import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/**
 * Whether a second belongs to an interval as seen from one side.
 *
 * From the right the begin belongs to it and the end does not, from the left the reverse.
 */
export function holdsAt(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  side: AutoMovieCompilerSide,
): boolean {
  return side === "right"
    ? start <= second && second < end
    : start < second && second <= end;
}
