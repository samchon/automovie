import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { ILimb } from "./ILimb";

export const RIGHT_LEG: ILimb = {
  end: "rightFoot",
  endAt: AutoMovieEngineBoneIndex.rightFoot,
  middle: "rightLowerLeg",
  middleAt: AutoMovieEngineBoneIndex.rightLowerLeg,
  start: "rightUpperLeg",
  startAt: AutoMovieEngineBoneIndex.rightUpperLeg,
  goal: (limbs) => limbs.rightLeg,
  written: (limbs, goal) => ({ ...limbs, rightLeg: goal }),
};
