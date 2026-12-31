import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Brightness of hair along its way, one in the middle of it.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the darker root and the
 *   tip of its portrait, at the depth of roots and tips that every cut of it starts with
 *
 * @param along Place on the hair, from zero at the root to one.
 */
export function toneHumanHair(along: number): number {
  const root: number = 1 -
    0.018 * ROOTS * (1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.23, along));
  const tip: number = (1 +
    0.004 * TIPS * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.18, 0.88, along)) *
    (1 -
    0.34 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.38, 0.82, along));
  return root * tip;
}

/** Darkness of the roots, of a hundred. */
const ROOTS: number = 32;

/** Lightness of the tips, of a hundred. */
const TIPS: number = 15;
