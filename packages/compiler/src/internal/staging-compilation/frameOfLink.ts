import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Read the frame of one link out of a row with seven numbers for each. */
export function frameOfLink(
  frames: ArrayLike<number>,
  link: number,
): IAutoMovieRigidTransform {
  const at: number = 7 * link;
  return {
    position: { x: frames[at]!, y: frames[at + 1]!, z: frames[at + 2]! },
    rotation: {
      x: frames[at + 3]!,
      y: frames[at + 4]!,
      z: frames[at + 5]!,
      w: frames[at + 6]!,
    },
  };
}
