import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What the push-off is built from.
 */
export interface IJumpPushProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The fixed entry snapshot supplying this push's initial values and rates.
   */
  entry: IAutoMovieMotionHumanEntryState;

  /**
   * The foot that pushes off.
   */
  takeoff: AutoMovieHumanSide;

  /**
   * The foot that leaves at once.
   */
  reaching: AutoMovieHumanSide;

  /**
   * The take-off foot as entered.
   */
  support: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The take-off foot's heading, degrees.
   */
  supportHeading: number;

  /**
   * The take-off foot's pitch as entered, degrees; positive with the toes up.
   */
  supportPitch: number;

  /**
   * The take-off foot's heel, world metres.
   */
  heel: IAutoMovieVector3;

  /**
   * The take-off foot's toes' joint once flat, world metres.
   */
  ball: IAutoMovieVector3;

  /**
   * The upright stand the pelvis comes to.
   */
  upright: IAutoMovieMotionHumanStandUpright.IAlignment;

  /**
   * The jump's heading, degrees.
   */
  heading: number;

  /**
   * The push-off's seconds.
   */
  push: number;

  /**
   * Where the reaching ankle is drawn to in the body's frame, metres.
   */
  tuck: IAutoMovieVector3;

  /**
   * The raw push Hermite root at local seconds, held at its endpoints.
   */
  rootAt: (t: number) => IAutoMovieVector3;

  /**
   * The knee's bend point for a side and a heading, read at a root.
   */
  knee: (
    side: AutoMovieHumanSide,
    yaw: number,
  ) => (root: IAutoMovieVector3) => IAutoMovieVector3;
}
