import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

/**
 * Share of a hair that shows near its root.
 *
 * Many hairs come out of the skin along one line. Each fades in over about a centimetre, one
 * sooner than the next, so that no line shows where they begin. A short hair fades in over
 * less than a quarter of itself.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the softness of the hairline
 *   of its strands, with the width of its fitted cuts
 *
 * @param arc Way from the root, metres.
 * @param length Length of the hair, metres.
 * @param chance One number of the hair, from zero to one.
 */
export function enterHumanHair(arc: number, length: number, chance: number): number {
  return 0.03 + 0.97 * U.smoothstepBetween(0, Math.min(0.22 * length, 0.01 * (0.83 + 0.34 * chance)) || 1, arc);
}
