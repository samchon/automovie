import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The carry's inputs at one second.
 */
export interface IHumanArmJointTrajectoryInput {
  /**
   * The posture, with the goals of the arms to carry.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The arms to carry.
   */
  sides: readonly AutoMovieHumanSide[];

  /**
   * The held angles of each arm to carry.
   */
  held: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  >;

  /**
   * How far each arm is from its held angles to its goal.
   */
  weight: number;

  /**
   * The arrival's posture the clearing trajectory is planned against, if fixed.
   */
  planned?: IAutoMovieMotionHumanPosture;
}
