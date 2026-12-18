import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { armLengths } from "../throwing/armLengths";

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
