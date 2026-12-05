import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";
import { HUMAN_DIGIT_JOINT_RELIEF_SHARE } from "./HUMAN_DIGIT_JOINT_RELIEF_SHARE";
import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";


/**
 * Its slope along the line, mm per mm.
 *
 * @param input The joint.
 * @param s Arc length along the line, mm.
 */
export function humanDigitJointReliefSlope(
  input: IAutoMovieHumanDigitJointRelief.IInput,
  s: number,
): number {
  return (
    (HUMAN_DIGIT_JOINT_RELIEF_SHARE *
      input.radius *
      humanHandWindowBump((s - input.at) / input.half).slope) /
    input.half
  );
}
