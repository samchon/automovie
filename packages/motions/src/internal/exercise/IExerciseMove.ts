import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

/**
 * A repeated movement between two positions, stated for any body and for the right side.
 *
 * A shape names only what the exercise is made of. What bears the body gives the rest:
 * hips and ankles over planted feet are never stated.
 */
export interface IExerciseMove {
  /** The position each repetition starts from and comes back to. */
  readonly rest: IAutoMovieMotionHumanPose.IBodyShape | "entered";

  /** The position each repetition reaches. */
  readonly effort: IAutoMovieMotionHumanPose.IBodyShape;

  /** Positions passed on the way to the effort, in order; none when absent. */
  readonly out?: readonly IExerciseMove.IPassed[];

  /** Positions passed on the way back, in order; none when absent. */
  readonly back?: readonly IExerciseMove.IPassed[];

  /** Where the hands are; the shapes alone place them when absent. */
  readonly hands?: IExerciseMove.IHands;

  /** What the planted feet bear on; the soles when absent. */
  readonly bears?: "ball";

  /**
   * How the working leg leaves the floor: it lands in the pause after each repetition,
   * or swings through all of them. Both feet stay down when absent.
   */
  readonly lifts?: "lands" | "swings";
}

export namespace IExerciseMove {
  /** A position passed without a stop. */
  export interface IPassed {
    /** The share of the way's time at which it is passed, between 0 and 1. */
    readonly at: number;

    /** The position. */
    readonly shape: IAutoMovieMotionHumanPose.IBodyShape;
  }

  /** The hands' places at both positions, for the side that works. */
  export interface IHands {
    /** The places at the start of a repetition; the arms' own rest when absent. */
    readonly rest?: Places;

    /** The places at the effort. */
    readonly effort: Places;
  }

  /** The place of each hand the exercise puts somewhere, for a working side. */
  export type Places = (
    working: AutoMovieHumanSide,
  ) => Readonly<Partial<Record<AutoMovieHumanSide, IHand>>>;

  /** One hand at its place. */
  export interface IHand {
    /** The place, read live on the performer. */
    readonly at: IAutoMovieMotionFrameTarget;

    /** The surface of the hand that is there. */
    readonly surface: IAutoMovieMotionHumanHand.Surface;

    /** The hand lies on the body there; it stays in the air when absent. */
    readonly touch?: true;
  }
}
