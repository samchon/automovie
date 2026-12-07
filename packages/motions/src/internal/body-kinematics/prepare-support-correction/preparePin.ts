import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IPin } from "./IPin";

export function preparePin(bone: AutoMovieHumanoidBone): IPin {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return {
    limb:
      bone === "leftLowerLeg"
        ? ["leftUpperLeg", "leftLowerLeg"]
        : bone === "rightLowerLeg"
          ? ["rightUpperLeg", "rightLowerLeg"]
          : [],
    target: (bones) => ({ bone, goal: bones[index]!.worldPosition }),
  };
}
