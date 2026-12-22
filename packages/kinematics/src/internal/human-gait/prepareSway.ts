import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the sway of a standing body that was given a speed and keeps its
 * feet.
 *
 * The ankles hold a third more than gravity's own toppling torque (Peterka
 * 2002, Journal of Neurophysiology 88:1097), so the pendulum returns at
 * `w / sqrt(3)`. Critical damping gives `v t e^(-w t / sqrt(3))`, the fastest
 * return that does not swing past the rest.
 *
 * @param velocity The speed given at zero, metres per second.
 * @param frequency The pendulum's `w`, per second.
 * @returns How fast the sway dies out, per second, and the second from which the
 *   body cannot be told from its rest.
 */
export function prepareSway(velocity: IAutoMovieVector3, frequency: number): { rate: number; seconds: number } {
  const rate: number = frequency / Math.sqrt(3);
  const speed: number = V.length(velocity);
  function lean(second: number): number {
    return second * Math.exp(-rate * second);
  }
  // The displacement only falls after its peak at `1 / rate`.
  const peak: number = 1 / rate;
  if (speed * lean(peak) <= Film.FILM_REFINEMENT) return { rate, seconds: 0 };
  let high: number = 2 * peak;
  while (speed * lean(high) > Film.FILM_REFINEMENT) high *= 2;
  return { rate, seconds: Math3.bracketedCrossing({
    f: (second: number): number => Film.FILM_REFINEMENT - speed * lean(second),
    past: (value: number): boolean => value >= 0,
    low: peak, high, tolerance: 1e-9,
  }).high };
}
