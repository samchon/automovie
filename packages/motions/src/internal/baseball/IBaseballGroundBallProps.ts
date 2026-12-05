import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Prepared body and reach inputs for the ground-ball stance. */
export interface IBaseballGroundBallProps {
  /**
   * The `local` `baseball.plan` prepared.
   */
  local: (v: IAutoMovieVector3) => IAutoMovieVector3;

  /** Glove lead in arm lengths. */
  ahead: number;

  /** Reach in arm lengths. */
  reach: number;

  /** Upper end of the pitch search in degrees. */
  maximumPitch: number;

  /**
   * The `entry` `baseball.plan` prepared.
   */
  entry: IAutoMovieMotionHumanPosture;

  /**
   * The `arm` `baseball.plan` prepared.
   */
  arm: number;

  /**
   * The `body` `baseball.plan` prepared.
   */
  body: IAutoMovieMotionHumanActionContext["body"];

  /**
   * The `m` `baseball.plan` prepared.
   */
  m: IAutoMovieMotionHumanActionContext["body"]["measure"];

  /**
   * The `modifiers` `baseball.plan` prepared.
   */
  modifiers: IAutoMovieMotionManner.IModifiers;

  /**
   * The `context` `baseball.plan` prepared.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>;

  /**
   * The `crouch` `baseball.plan` prepared.
   */
  crouch: (
    depth: number,
    pitch: number,
    legs?: readonly AutoMovieHumanSide[],
  ) => IAutoMovieMotionHumanPrimitive;

  /**
   * The `placed` `baseball.plan` prepared.
   */
  placed: (
    side: AutoMovieHumanSide,
    place: IAutoMovieMotionHumanPlaced.IArm["place"],
    shape: IAutoMovieMotionHumanHand.Shape,
    bend: IAutoMovieMotionHumanPlaced.IArm["bend"],
    together?: IAutoMovieMotionHumanArmPlanned.ITogether,
  ) => IAutoMovieMotionHumanPrimitive[];
}
