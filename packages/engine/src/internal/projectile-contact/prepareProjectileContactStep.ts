import type { IAutoMovieProjectile, IAutoMovieProjectileFirstContact } from "@automovie/interface";

import { prepareProjectileContactSpeed } from "./prepareProjectileContactSpeed";
import { readProjectileContactStep } from "./readProjectileContactStep";

/**
 * The sweep's step: `thickness` over the largest speed any point of the
 * projectile reaches in the span, so it moves less than the thinnest collider
 * in one step. A drag-free flight's squared speed is convex in time, so its
 * two endpoint speeds bound the span. Positive drag uses the still-air
 * global bound or the prepared Hermite interval bounds with wind, and a
 * spinning tail adds its turning speed. A step longer than
 * the span, an infinite one where the thickness outruns any speed, is the
 * span itself. A collider's departure certificate reads the same step as the
 * scan's next grid second.
 *
 * @param projectile The flight.
 * @param options The projectile's tail and the thinnest collider.
 * @returns A reader of the step, seconds, by the seconds since launch the
 *   search covers.
 */
export function prepareProjectileContactStep(
  projectile: IAutoMovieProjectile,
  options: IAutoMovieProjectileFirstContact.IOptions,
): (span: IAutoMovieProjectileFirstContact.ISpan) => number {
  /**
   * The sweep's step: `thickness` over the largest speed any point of the
   * projectile reaches in the span, so it moves less than the thinnest collider
   * in one step. A drag-free flight's squared speed is convex in time, so its
   * two endpoint speeds bound the span. Positive drag uses the still-air
   * global bound or the prepared Hermite interval bounds with wind, and a
   * spinning tail adds its turning speed. A step longer than
   * the span, an infinite one where the thickness outruns any speed, is the
   * span itself. A collider's departure certificate reads the same step as the
   * scan's next grid second.
   * Parameter projectile: The flight.
   * Parameter span: Seconds since launch the search covers.
   * Parameter options: The projectile's tail and the thinnest collider.
   * Returns: The step, seconds.
   */
  const speed: (span: IAutoMovieProjectileFirstContact.ISpan) => number =
    prepareProjectileContactSpeed(projectile, options);
  return (span: IAutoMovieProjectileFirstContact.ISpan): number =>
    readProjectileContactStep(span, options, speed(span));
}
