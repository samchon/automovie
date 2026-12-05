import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * One arm of the group: its side, rest, return, the bone of another arm its
 * grip rides and the seed of the law's own fit of its hold's first goal.
 */
export interface IHumanArmTrajectoryArm {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The arm's angles as the trajectory leaves.
   */
  rest: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The arm's angles the trajectory returns to; the rest when absent.
   */
  back?: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The bone of another arm of the group whose grip this one rides.
   */
  on?: string;

  /**
   * The seed of the law's own fit of the hold's first goal.
   */
  hold?: IAutoMovieSwivelSeed;
}
