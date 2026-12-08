import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Named hand contact and its prepared digit closure.
 */
export interface IHumanAidWalkGripHand {
  /**
   * Holding side.
   */
  side: AutoMovieHumanSide;

  /**
   * Model-space grip.
   */
  affordance: IAutoMovieAffordance;

  /**
   * Distance along the actual grip rod from its centre.
   */
  offset: number;

  /**
   * Hand approach about the grip axis, in degrees.
   */
  angle: number;

  /**
   * The crutch user's wrist-relative palm used to seat it on the rod.
   */
  palm?: IAutoMovieMotionHumanHand.IFrame;

  /**
   * Fitted closure over the actual grip collider.
   */
  digits: IAutoMovieMotionHumanPosture["joints"];
}
