import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Read a body's pendulum eigenfrequency `sqrt(g / l)`, radians per second.
 *
 * `g` is standard gravity and `l` the pendulum length
 * (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum`), as
 * `AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency` reads.
 *
 * @param body The body.
 * @returns Radians per second.
 */
export function readStaggerPendulumFrequency(
  body: IAutoMovieMotionHumanActionContext["body"],
): number {
  return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
      body.measure.hipHeight,
    ),
  );
}
