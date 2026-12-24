import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * An airborne angular-momentum specification in world kilogram square metres
 * per second. Performance flight planning uses the body's changing inertia to
 * determine rotation.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightMomentum {
  /** The discriminator. */
  kind: "momentum";

  /** World kg m²/s about the centre of mass. */
  momentum: IAutoMovieVector3;
}
