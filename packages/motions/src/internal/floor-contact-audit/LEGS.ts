import { AutoMovieCoreBoneNames } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/** Select each leg's floor by canonical bone index. */
export const LEGS: readonly (AutoMovieHumanSide | undefined)[] =
  AutoMovieCoreBoneNames.map(
    (bone: AutoMovieHumanoidBone): AutoMovieHumanSide | undefined => {
      if (
        bone === "leftUpperLeg" ||
        bone === "leftLowerLeg" ||
        bone === "leftFoot" ||
        bone === "leftToes"
      )
        return "left";
      if (
        bone === "rightUpperLeg" ||
        bone === "rightLowerLeg" ||
        bone === "rightFoot" ||
        bone === "rightToes"
      )
        return "right";
      return undefined;
    },
  );
