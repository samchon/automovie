import type { IAutoMovieHumanDigitCrease } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { HUMAN_DIGIT_CREASE_DEPTH_SHARE } from "./HUMAN_DIGIT_CREASE_DEPTH_SHARE";
import { HUMAN_DIGIT_CREASE_WIDTH_SHARE } from "./HUMAN_DIGIT_CREASE_WIDTH_SHARE";

/**
 * How far the skin sinks into the groove at arc length `s`, mm, toward the
 * bone.
 *
 * @param input The crease.
 * @param s Arc length along the line, mm.
 */
export function humanDigitCreaseDepth(
  input: IAutoMovieHumanDigitCrease.IInput,
  s: number,
): number {
  return (
    HUMAN_DIGIT_CREASE_DEPTH_SHARE *
    input.palmar *
    humanHandWindowBump(
      (s - input.at) / (HUMAN_DIGIT_CREASE_WIDTH_SHARE * input.radius),
    ).value
  );
}
