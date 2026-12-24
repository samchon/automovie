import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/** How a body makes itself comfortable, and for how long. */
export interface ILounge extends ILounge.IBearing {
  /**
   * Seconds from the entered posture into this one.
   *
   * @exclusiveMinimum 0
   */
  readonly settle: number;

  /**
   * Seconds it stays.
   *
   * @exclusiveMinimum 0
   */
  readonly hold: number;

  /**
   * Seconds back to the entered posture. It stays in this one for what follows when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  readonly leave?: number;

  /** The quality of the whole; none when absent. */
  readonly manner?: IAutoMovieMotionManner;
}

/** The parts of an {@link ILounge}. */
export namespace ILounge {
  /** What a body at ease bears on, and its posture there. */
  export interface IBearing {
    /** Whether it stays on its seat or on its feet. */
    readonly base: "seated" | "standing";

    /**
     * The whole posture it settles into: the pitch, negative back, and the joints the
     * supports do not decide.
     */
    readonly posture: Exclude<IAutoMovieMotionHumanBase.ISupportKey["posture"], "entered">;

    /** What it comes to bear against besides its seat and its feet; nothing when absent. */
    readonly against?: readonly IProp[];

    /** Each foot that leaves its place for another; a foot left out stays where it is. */
    readonly feet?: Readonly<Partial<Record<AutoMovieHumanSide, IFoot>>>;

    /**
     * Each hand laid on the body itself, such as on a shin; the hands stay free when
     * absent.
     *
     * @maxItems 2
     */
    readonly wraps?: readonly IWrap[];
  }

  /** A part of the body and what it bears against. */
  export interface IProp {
    /** The part: the back, an elbow, a forearm, a hand behind the body or a region. */
    readonly effector: IAutoMovieMotionHumanBase.ISupportEffector;

    /** The point it bears at, +Y out of the surface. */
    readonly on: IAutoMovieMotionFrameTarget;
  }

  /** Where a foot is drawn up to. */
  export interface IFoot {
    /** The place its sole rests on, +Y out of the surface. */
    readonly on: IAutoMovieMotionFrameTarget;

    /**
     * Metres the foot clears what lies on its way.
     *
     * @minimum 0
     */
    readonly lift: number;
  }

  /** A hand laid on the body. */
  export interface IWrap {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** The surface of the hand; the palm when absent. */
    readonly surface?: IAutoMovieMotionHumanHand.Surface;

    /** Where it lies on the body. */
    readonly on: IAutoMovieMotionFrameTarget;
  }
}
