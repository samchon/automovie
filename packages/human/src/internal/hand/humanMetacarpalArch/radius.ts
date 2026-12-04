import type { IAutoMovieHumanMetacarpalArch } from "@automovie/interface";

import { BONE_SHARE } from "./BONE_SHARE";
import { TISSUE } from "./TISSUE";

export function radius(input: IAutoMovieHumanMetacarpalArch.IInput): number {
  return BONE_SHARE * input.root + TISSUE;
}
