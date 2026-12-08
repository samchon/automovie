import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { ILimb } from "./ILimb";

export const RIGHT_ARM: ILimb = {
  end: "rightHand",
  endAt: AutoMovieEngineBoneIndex.rightHand,
  middle: "rightLowerArm",
  middleAt: AutoMovieEngineBoneIndex.rightLowerArm,
  start: "rightUpperArm",
  startAt: AutoMovieEngineBoneIndex.rightUpperArm,
  goal: (limbs) => limbs.rightArm,
  written: (limbs, goal) => ({ ...limbs, rightArm: goal }),
};
