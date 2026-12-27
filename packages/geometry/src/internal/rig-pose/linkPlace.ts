import type { IAutoMovieVector3 } from "@automovie/interface";

/** The origin of a link among the seven numbers that `placeLinks` writes for each. */
export function linkPlace(
  frames: ArrayLike<number>,
  link: number,
): IAutoMovieVector3 {
  const at: number = 7 * link;
  return { x: frames[at]!, y: frames[at + 1]!, z: frames[at + 2]! };
}
