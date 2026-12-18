import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";
import { QUADRUPED } from "./QUADRUPED";

/** The bird dog's key: one arm reached ahead and the other side's leg back. */
export function birdDog(arm: AutoMovieHumanSide): IAutoMovieMotionHumanLieDown.IPose {
  const leg: AutoMovieHumanSide = arm === "left" ? "right" : "left";
  return {
    ...QUADRUPED,
    joints: {
      ...QUADRUPED.joints,
      [`${arm}UpperArm`]: [170, 5, 0],
      [`${arm}LowerArm`]: [0, 0, 0],
      [`${leg}UpperLeg`]: [0, 0, 0],
      [`${leg}LowerLeg`]: [0, 0, 0],
    },
  };
}
