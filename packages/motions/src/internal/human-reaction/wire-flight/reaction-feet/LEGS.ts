import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ILeg } from "./ILeg";

/**
 * Each side's leg.
 */
export const LEGS: Record<AutoMovieHumanSide, ILeg> = {
  left: {
    upper: AutoMovieEngineBoneIndex.leftUpperLeg,
    lower: AutoMovieEngineBoneIndex.leftLowerLeg,
    foot: AutoMovieEngineBoneIndex.leftFoot,
    toes: "leftToes",
    limb: "leftLeg",
  },
  right: {
    upper: AutoMovieEngineBoneIndex.rightUpperLeg,
    lower: AutoMovieEngineBoneIndex.rightLowerLeg,
    foot: AutoMovieEngineBoneIndex.rightFoot,
    toes: "rightToes",
    limb: "rightLeg",
  },
};
