import type { IAutoMovieHumanMetacarpalArch } from "@automovie/interface";

import { HUMAN_METACARPAL_ARCH_BONE_SHARE } from "./HUMAN_METACARPAL_ARCH_BONE_SHARE";
import { HUMAN_METACARPAL_ARCH_TISSUE } from "./HUMAN_METACARPAL_ARCH_TISSUE";

/**
 * The arch's circle radius, mm.
 *
 * @param input The arch's inputs.
 */
export function humanMetacarpalArchRadius(
  input: IAutoMovieHumanMetacarpalArch.IInput,
): number {
  return HUMAN_METACARPAL_ARCH_BONE_SHARE * input.root +
    HUMAN_METACARPAL_ARCH_TISSUE;
}
