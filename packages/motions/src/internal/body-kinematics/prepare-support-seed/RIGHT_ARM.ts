import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { ILimb } from "./ILimb";

export const RIGHT_ARM: ILimb = {
  end: "rightHand",
  endAt: AutoMovieCoreBoneIndex.rightHand,
  middle: "rightLowerArm",
  middleAt: AutoMovieCoreBoneIndex.rightLowerArm,
  start: "rightUpperArm",
  startAt: AutoMovieCoreBoneIndex.rightUpperArm,
  goal: (limbs) => limbs.rightArm,
  written: (limbs, goal) => ({ ...limbs, rightArm: goal }),
};
