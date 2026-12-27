import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The turn of a link among the seven numbers that `placeLinks` writes for each. */
export function linkTurn(
  frames: ArrayLike<number>,
  link: number,
): IAutoMovieQuaternion {
  const at: number = 7 * link + 3;
  return {
    x: frames[at]!,
    y: frames[at + 1]!,
    z: frames[at + 2]!,
    w: frames[at + 3]!,
  };
}
