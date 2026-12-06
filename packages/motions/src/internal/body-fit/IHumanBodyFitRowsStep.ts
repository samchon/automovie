import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";

/**
 * One step's inputs.
 */
export interface IHumanBodyFitRowsStep {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The reading the step starts from.
   */
  at: IHumanBodyFitRowsReading;

  /**
   * The variables' motions there.
   */
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[];

  /**
   * Each variable's solved unit, in its own.
   */
  units: readonly number[];

  /**
   * The fixed ordered variable domain [0,n), shared read-only by all dense
   * coefficient rows of this fit.
   */
  index: readonly number[];

  /**
   * The goals.
   */
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /**
   * Geometric included angles held by the same fit.
   */
  angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[];

  /**
   * A positional centre-of-mass goal, if requested.
   */
  centre?: IAutoMovieMotionHumanFitGoals.ICentre;

  /**
   * The floor's price per millimetre.
   */
  price: number;

  /**
   * Each bearing part's lowest support candidate at the reading, as indices
   * into its heights (`lowest`): the point the part rests on, re-selected at
   * every reading as the merit's is.
   */
  touching: readonly number[];
}
