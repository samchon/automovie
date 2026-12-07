import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/** What the goals are solved on. */
export interface IProps {
  /** The body as its tracks left it. */
  posture: IAutoMovieMotionHumanPosture;

  /** What the posture track read, whose digit goals are fitted. */
  read: IAutoMovieMotionHumanPosture;

  /** The limbs' goals, turned into the world. */
  limbs: IAutoMovieMotionHumanPosture["limbs"];

  /** The seed each limb is solved from. */
  near: IAutoMovieMotionHumanResolveHumanPosture.INear;

  /** The legs' fit, where they hold still. */
  legs: IAutoMovieMotionHumanPreparedFits.ILegs | undefined;
}
