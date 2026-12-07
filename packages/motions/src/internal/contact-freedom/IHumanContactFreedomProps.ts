import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What a hand's freedom on an affordance is read from.
 */
export interface IHumanContactFreedomProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;
  /**
   * The affordance held.
   */
  affordance: IAutoMovieAffordance;
  /**
   * The grip it is held in.
   */
  grip: AutoMovieGripKind;
  /**
   * The affordance's wrapped axis, world (`IAutoMovieMotionHumanGrasp.
   * ITarget.axis`).
   */
  axis: IAutoMovieVector3;
  /**
   * The closed hand's world rotation.
   */
  hand: IAutoMovieQuaternion;
}
