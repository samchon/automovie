import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPlacedLegFit } from "./IPlacedLegFit";
import type { ITrajectoryLimbSwivelsSpan } from "./ITrajectoryLimbSwivelsSpan";

/**
 * What a law's legs are traced from.
 */
export interface ITrajectoryHumanLegsProps {
  /** A moving mount's leg knots from this action's placement. */
  legFits?: IPlacedLegFit[];

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The law's posture at a second since its start, its leg goals, root and
   * trunk as it writes them; its other goals are not read.
   */
  posture(t: number): IAutoMovieMotionHumanPosture;

  /**
   * The seconds the trajectory covers, from the law's start.
   */
  span: ITrajectoryLimbSwivelsSpan;

  /**
   * Seconds inside the span the trajectory keeps a knot at; none when absent.
   */
  instants?: readonly number[];

  /**
   * The displayed pose the action is entered with.
   */
  entry: IAutoMoviePose;
}
