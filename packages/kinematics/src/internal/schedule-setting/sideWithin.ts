import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/** The side from which a movement is read. At its first and at its last second it has a velocity on one side alone. */
export function sideWithin(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  side: AutoMovieCompilerSide,
): AutoMovieCompilerSide {
  if (second <= start) return "right";
  return second >= end ? "left" : side;
}
