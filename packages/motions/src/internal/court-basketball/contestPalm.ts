import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import { armLengths } from "../throwing/armLengths";

/**
 * Raise a palm above and ahead of its own shoulder, facing forward with the
 * fingers up. Distances are in arm lengths.
 */
export function contestPalm(
  side: AutoMovieHumanSide,
  height: number,
  forward: number,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "proportional",
      of: { type: "place", name: "shoulder", side },
      x: armLengths(side === "left" ? 0.1 : -0.1),
      y: armLengths(height),
      z: armLengths(forward),
      facing: { y: { x: 0, y: 0, z: 1 }, z: { x: 0, y: 1, z: 0 } },
    },
    track: "live",
  };
}
