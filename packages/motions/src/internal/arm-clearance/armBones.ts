import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IArmBones } from "./IArmBones";

/**
 * A side's arm bones.
 */
export function armBones(side: AutoMovieHumanSide): IArmBones {
  return side === "left"
    ? { upper: "leftUpperArm", lower: "leftLowerArm", hand: "leftHand" }
    : { upper: "rightUpperArm", lower: "rightLowerArm", hand: "rightHand" };
}
