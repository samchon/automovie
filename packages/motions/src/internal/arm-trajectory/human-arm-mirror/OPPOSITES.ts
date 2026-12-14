import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { otherSide } from "./otherSide";

/**
 * Each rig bone's name on the other side, at the bone's own index.
 */
export const OPPOSITES: readonly string[] = Object.keys(AutoMovieCoreBoneIndex)
  .sort(
    (a: string, b: string): number =>
      AutoMovieCoreBoneIndex[a as AutoMovieHumanoidBone] -
      AutoMovieCoreBoneIndex[b as AutoMovieHumanoidBone],
  )
  .map(otherSide);
