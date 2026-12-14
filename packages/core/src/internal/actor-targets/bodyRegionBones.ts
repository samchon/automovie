import type {
  AutoMovieBodyRegion,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { HEAD_BONES } from "./HEAD_BONES";
import { LOWER_BODY } from "./LOWER_BODY";
import { UPPER_BODY } from "./UPPER_BODY";

export function bodyRegionBones(
  region: AutoMovieBodyRegion,
): readonly AutoMovieHumanoidBone[] {
  if (region === "lowerBody") return LOWER_BODY;
  if (region === "upperBody") return UPPER_BODY;
  if (region === "head") return HEAD_BONES;
  if (region === "face") return [];
  return [...LOWER_BODY, ...UPPER_BODY, ...HEAD_BONES]; // fullBody
}
