import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { HUMAN_DIGIT_JOINT_RELIEF_SHARE } from "./HUMAN_DIGIT_JOINT_RELIEF_SHARE";

/**
 * The outward displacement of the skin at arc length `s`, mm.
 *
 * @param input The joint.
 * @param s Arc length along the line, mm.
 */
export function humanDigitJointReliefHeight(
  input: IAutoMovieHumanDigitJointRelief.IInput,
  s: number,
): number {
  return (
    HUMAN_DIGIT_JOINT_RELIEF_SHARE *
    input.radius *
    humanHandWindowBump((s - input.at) / input.half).value
  );
}
