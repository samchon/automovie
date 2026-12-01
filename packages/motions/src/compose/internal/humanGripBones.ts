import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

/*
 * A digit's bones, proximal to distal.
 * Parameter side: The hand.
 * Returns: The reader of a digit's three bones.
 */
export function prepareHumanGripBones(
  side: AutoMovieHumanSide,
): (digit: IAutoMovieMotionHumanGrip.Digit) => AutoMovieHumanoidBone[] {
  return (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
    AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`);
}
