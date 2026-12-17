import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { armLengths } from "../throwing/releaseWrist";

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

/** Bend the elbow toward a point beside its shoulder, in arm lengths outward. */
export function contestElbow(
  side: AutoMovieHumanSide,
  toward: IAutoMovieVector3,
): IAutoMovieMotionHumanReach.IElbow {
  return {
    type: "pole",
    target: {
      type: "proportional",
      of: { type: "place", name: "shoulder", side },
      x: armLengths(side === "left" ? toward.x : -toward.x),
      y: armLengths(toward.y),
      z: armLengths(toward.z),
    },
  };
}
