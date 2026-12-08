import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * What a jump push's pass reads and what it is.
 */

/**
 * What a jump push builds its pass from.
 */
export interface IJumpPushPassingScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The jump's heading, degrees.
   */
  heading: number;

  /**
   * The foot that leaves at once.
   */
  reaching: AutoMovieHumanSide;

  /**
   * The take-off foot as entered.
   */
  support: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The reaching ankle's start, world metres.
   */
  from: IAutoMovieVector3;
}
