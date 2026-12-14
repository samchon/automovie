import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { ILimb } from "./ILimb";

export const LEFT_ARM: ILimb = {
  end: "leftHand",
  endAt: AutoMovieCoreBoneIndex.leftHand,
  middle: "leftLowerArm",
  middleAt: AutoMovieCoreBoneIndex.leftLowerArm,
  start: "leftUpperArm",
  startAt: AutoMovieCoreBoneIndex.leftUpperArm,
  goal: (limbs) => limbs.leftArm,
  written: (limbs, goal) => ({ ...limbs, leftArm: goal }),
};
