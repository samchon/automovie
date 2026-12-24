import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Read the frame of one link out of the frames of all, or that of the world for a link of -1. */
export function readLinkFrame(
  frames: Float64Array,
  link: number,
): IAutoMovieRigidTransform {
  if (link < 0)
    return { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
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
