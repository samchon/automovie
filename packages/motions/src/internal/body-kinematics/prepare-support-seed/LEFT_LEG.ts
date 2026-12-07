import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { ILimb } from "./ILimb";

export const LEFT_LEG: ILimb = {
  end: "leftFoot",
  endAt: AutoMovieEngineBoneIndex.leftFoot,
  middle: "leftLowerLeg",
  middleAt: AutoMovieEngineBoneIndex.leftLowerLeg,
  start: "leftUpperLeg",
  startAt: AutoMovieEngineBoneIndex.leftUpperLeg,
  goal: (limbs) => limbs.leftLeg,
  written: (limbs, goal) => ({ ...limbs, leftLeg: goal }),
};
