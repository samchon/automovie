import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { DIGITS } from "./DIGITS";

/** The bones of a hand's five digits, the thumb last. */
export function digitBones(side: AutoMovieHumanSide): AutoMovieHumanoidBone[] {
  return DIGITS.flatMap(
    (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
      AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`),
  );
}
