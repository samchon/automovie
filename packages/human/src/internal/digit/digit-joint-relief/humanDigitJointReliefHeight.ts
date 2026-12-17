import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { humanDigitJointReliefAmplitude } from "./humanDigitJointReliefAmplitude";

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
    humanDigitJointReliefAmplitude(input) *
    humanHandWindowBump((s - input.at) / input.half).value
  );
}
