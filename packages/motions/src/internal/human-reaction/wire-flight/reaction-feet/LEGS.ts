import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ILeg } from "./ILeg";

/**
 * Each side's leg.
 */
export const LEGS: Record<AutoMovieHumanSide, ILeg> = {
  left: {
    upper: AutoMovieCoreBoneIndex.leftUpperLeg,
    lower: AutoMovieCoreBoneIndex.leftLowerLeg,
    foot: AutoMovieCoreBoneIndex.leftFoot,
    toes: "leftToes",
    limb: "leftLeg",
  },
  right: {
    upper: AutoMovieCoreBoneIndex.rightUpperLeg,
    lower: AutoMovieCoreBoneIndex.rightLowerLeg,
    foot: AutoMovieCoreBoneIndex.rightFoot,
    toes: "rightToes",
    limb: "rightLeg",
  },
};
