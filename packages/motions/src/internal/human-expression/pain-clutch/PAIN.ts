import type { AutoMovieMotionHumanExpression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import type { IPain } from "./IPain";

export const PAIN: Readonly<Record<AutoMovieMotionHumanExpression.PainSite, IPain>> = {
  head: {
    regions: { left: "templeLeft", right: "templeRight" },
    angles: { head: [10, 0, 0], neck: [4, 0, 0] },
  },
  chest: {
    regions: { left: "sternum", right: "sternum" },
    angles: { chest: [10, 0, 0], head: [6, 0, 0] },
  },
  back: {
    regions: { left: "lowerBack", right: "lowerBack" },
    angles: { spine: [4, 0, 0], chest: [4, 0, 0] },
  },
  neck: {
    regions: { left: "neckLeft", right: "neckRight" },
    angles: {
      neck: [4, 0, 0],
      leftShoulder: [0, 4, 0],
      rightShoulder: [0, 4, 0],
    },
  },
};
