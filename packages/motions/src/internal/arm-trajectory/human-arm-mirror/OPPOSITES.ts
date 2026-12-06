import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { otherSide } from "./otherSide";

/**
 * Each rig bone's name on the other side, at the bone's own index.
 */
export const OPPOSITES: readonly string[] = Object.keys(AutoMovieEngineBoneIndex)
  .sort(
    (a: string, b: string): number =>
      AutoMovieEngineBoneIndex[a as AutoMovieHumanoidBone] -
      AutoMovieEngineBoneIndex[b as AutoMovieHumanoidBone],
  )
  .map(otherSide);
