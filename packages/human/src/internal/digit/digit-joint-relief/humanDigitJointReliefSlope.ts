import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { humanDigitJointReliefAmplitude } from "./humanDigitJointReliefAmplitude";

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
    (humanDigitJointReliefAmplitude(input) *
      humanHandWindowBump((s - input.at) / input.half).slope) /
    input.half
  );
}
