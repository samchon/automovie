import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { ILimb } from "./ILimb";

export const LEFT_ARM: ILimb = {
  end: "leftHand",
  endAt: AutoMovieEngineBoneIndex.leftHand,
  middle: "leftLowerArm",
  middleAt: AutoMovieEngineBoneIndex.leftLowerArm,
  start: "leftUpperArm",
  startAt: AutoMovieEngineBoneIndex.leftUpperArm,
  goal: (limbs) => limbs.leftArm,
  written: (limbs, goal) => ({ ...limbs, leftArm: goal }),
};
