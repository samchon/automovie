import { FLOOR_SEAT_LEG_BONES } from "./FLOOR_SEAT_LEG_BONES";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Side sitting also measures its supporting shoulder, elbow and wrist.
 */
export const FLOOR_SEAT_SIDE_BONES: readonly AutoMovieHumanoidBone[] = [
  ...FLOOR_SEAT_LEG_BONES,
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
];
