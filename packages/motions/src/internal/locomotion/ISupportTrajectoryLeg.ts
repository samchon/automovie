import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One stepping foot's straight stretch between two trajectory points.
 */
export interface ISupportTrajectoryLeg {
  /**
   * The stepping foot.
   */
  side: AutoMovieHumanSide;

  /**
   * The heading the foot keeps, degrees.
   */
  yaw: number;

  /**
   * The toe joint's start, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * The toe joint's end, world metres.
   */
  to: IAutoMovieVector3;
}
