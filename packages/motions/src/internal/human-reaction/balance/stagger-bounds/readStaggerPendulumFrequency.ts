import { AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Read a body's pendulum eigenfrequency `sqrt(g / l)`, radians per second.
 *
 * `g` is standard gravity and `l` the pendulum length
 * (`AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassPendulum`), as
 * `AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassFrequency` reads.
 *
 * @param body The body.
 * @returns Radians per second.
 */
export function readStaggerPendulumFrequency(
  body: IAutoMovieMotionHumanActionContext["body"],
): number {
  return AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassFrequency(
    AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassPendulum(
      body.measure.hipHeight,
    ),
  );
}
