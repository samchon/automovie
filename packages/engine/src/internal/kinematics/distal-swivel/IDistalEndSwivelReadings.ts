import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export interface IDistalEndSwivelReadings {
  /**
   * The direction's component on the joint's flexion axis; the abduction's
   * sine is its negative.
   */
  onFlexion: IAutoMovieSwivelArcs.ISinusoid;

  /** The direction's component on the joint's abduction axis. */
  onAbduction: IAutoMovieSwivelArcs.ISinusoid;

  /** The direction's component on the joint's right-handed twist axis. */
  onTwist: IAutoMovieSwivelArcs.ISinusoid;
}
