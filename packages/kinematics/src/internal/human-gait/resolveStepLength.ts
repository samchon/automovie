import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import { LONGEST_STEP } from "./LONGEST_STEP";

/**
 * Resolve the step a body takes at a speed, in metres.
 *
 * Step length grows with the square root of speed: `1.2 Fr^(1/4)` hip heights
 * (Grieve and Gear 1966, Ergonomics 9:379), never past the longest step.
 *
 * @param stride The multiple of that length a style asks for.
 */
export function resolveStepLength(
  speed: number,
  hipHeight: number,
  stride: number,
): number {
  const froude: number = speed * speed / (Gravity.STANDARD * hipHeight);
  return hipHeight *
    Math.min(LONGEST_STEP, stride * 1.2 * Math.sqrt(Math.sqrt(froude)));
}
