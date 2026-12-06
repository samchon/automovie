import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { ISided } from "./ISided";

/**
 * Each hand's bone.
 */
export const HAND: ISided<AutoMovieHumanoidBone> = {
  left: "leftHand",
  right: "rightHand",
};
