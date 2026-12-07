import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { BONE_NAMES } from "../internal/skeleton-bones/BONE_NAMES";

/** Every humanoid bone name, at its index in `AutoMovieEngineBoneIndex`. */
export const AutoMovieEngineBoneNames: readonly AutoMovieHumanoidBone[] =
  BONE_NAMES;
