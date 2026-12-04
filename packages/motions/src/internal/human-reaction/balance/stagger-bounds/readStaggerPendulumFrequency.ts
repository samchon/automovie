import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * The pendulum's eigenfrequency `sqrt(g / l)` for a body
 * (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency`, standard gravity), `l` its
 * pendulum's length (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum`).
 * Parameter body: The body.
 * Returns: Radians per second.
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
