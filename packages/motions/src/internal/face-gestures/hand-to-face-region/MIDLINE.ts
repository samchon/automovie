import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The bones of the midline, which no side owns.
 */
export const MIDLINE: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  hips: true,
  spine: true,
  chest: true,
  upperChest: true,
  neck: true,
  head: true,
  jaw: true,
};
