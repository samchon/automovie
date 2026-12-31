import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Share of the redder fold that frames a nail, by the distance from its plate.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): a fold around the nail of
 *   `(1.02, 0.92, 0.88)` of the finger's colour. Its breadth is ours, and the blood of the
 *   person gives its colour
 *
 * @param distance Way to the nearest vertex of a nail, metres.
 */
export function weighHumanNailFold(distance: number): number {
  return 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.0006, 0.0028, distance);
}
