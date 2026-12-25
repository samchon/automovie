import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Name a run by what moves in it and when it begins, so that a repeated one takes the place of the first. */
export function runName(
  members: string,
  { start }: IAutoMovieMotionInterval,
): string {
  return `${start}/${members}`;
}
