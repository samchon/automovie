import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The trunk's segments a lowering folds onto the thighs: those above the
 * pelvis, which shares the hip joints with the thighs and so overlaps them by
 * its build.
 */
export const TRUNK: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  spine: true,
  chest: true,
  upperChest: true,
};
