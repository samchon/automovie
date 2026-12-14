import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { ILimb } from "./ILimb";

export const LEFT_LEG: ILimb = {
  end: "leftFoot",
  endAt: AutoMovieCoreBoneIndex.leftFoot,
  middle: "leftLowerLeg",
  middleAt: AutoMovieCoreBoneIndex.leftLowerLeg,
  start: "leftUpperLeg",
  startAt: AutoMovieCoreBoneIndex.leftUpperLeg,
  goal: (limbs) => limbs.leftLeg,
  written: (limbs, goal) => ({ ...limbs, leftLeg: goal }),
};
