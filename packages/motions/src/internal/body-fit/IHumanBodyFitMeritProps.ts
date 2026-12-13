import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanBodyFitTypesBalance,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanFloorBearing } from "./HumanFloorBearing";
import type { Props } from "./i-human-body-fit-merit-props/Props";
import type { IHumanFitPairsPair } from "./pairs/IHumanFitPairsPair";

/**
 * The merit's inputs.
 */
export interface IHumanBodyFitMeritProps extends Pick<
  IAutoMovieMotionHumanBodyFitTypes.IProps,
  Props
> {
  balance?: IAutoMovieMotionHumanBodyFitTypesBalance;

  /** The active support points for keyed contacts, in world metres. */
  balancePoints?: (
    bones: IAutoMovieResolvedBones,
  ) => readonly IAutoMovieVector3[];

  /**
   * The variables moved.
   */
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[];

  /**
   * The goals.
   */
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /**
   * The geometric included-angle goals.
   */
  angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[];

  /**
   * Each part that bears on the floor.
   */
  bearing: readonly HumanFloorBearing[];

  /**
   * The fold pairs kept apart.
   */
  pairs: readonly IHumanFitPairsPair[];

  /**
   * The preferred posture's variables, the objective's centre.
   */
  key: Float64Array;

  /**
   * The price of a millimetre a contact misses by (`HumanBodyFit.PRICE`).
   */
  price: number;

  /**
   * Optional position, floor, balance and clearance admission tolerance, in
   * metres (`HUMAN_BODY_FIT_TOLERANCE` when omitted).
   */
  tolerance?: number;

  /**
   * Optional angular admission tolerance for included-angle, normal and
   * rotation rows, in radians (`tolerance` when omitted).
   */
  angleTolerance?: number;
}
