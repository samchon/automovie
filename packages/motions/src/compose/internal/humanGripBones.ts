import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

/*
 * A digit's bones, proximal to distal.
 * Parameter side: The hand.
 * Parameter digit: The digit.
 * Returns: The three bones.
 */
export function humanGripBones(
  side: AutoMovieHumanSide,
  digit: IAutoMovieMotionHumanGrip.Digit,
): AutoMovieHumanoidBone[] {
  return AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`);
}
