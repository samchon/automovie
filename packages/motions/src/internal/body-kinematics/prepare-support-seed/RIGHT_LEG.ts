import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { ILimb } from "./ILimb";

export const RIGHT_LEG: ILimb = {
  end: "rightFoot",
  endAt: AutoMovieCoreBoneIndex.rightFoot,
  middle: "rightLowerLeg",
  middleAt: AutoMovieCoreBoneIndex.rightLowerLeg,
  start: "rightUpperLeg",
  startAt: AutoMovieCoreBoneIndex.rightUpperLeg,
  goal: (limbs) => limbs.rightLeg,
  written: (limbs, goal) => ({ ...limbs, rightLeg: goal }),
};
