import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/**
 * The second and side at which a motion is read.
 *
 * The begin of the motion is read from the right and its end from the left, whatever was
 * asked, because nothing lies on the other side.
 */
export function momentWithin(
  { start, end }: IAutoMovieMotionInterval,
  asked: number,
  facing: AutoMovieCompilerSide,
): { readonly second: number; readonly side: AutoMovieCompilerSide } {
  const second: number = Math.min(Math.max(asked, start), end);
  return {
    second,
    side: second <= start ? "right" : second >= end ? "left" : facing,
  };
}
