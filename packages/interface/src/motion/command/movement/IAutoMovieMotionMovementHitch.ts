import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A rope tied to something pass by pass, held there and let go, such as a lead
 * hitched to a ring.
 *
 * It states where the rope goes round, over and through. Its shape follows the
 * passes, and the hands that work it reach for the part each pass carries.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementHitch {
  /** A rope being tied. */
  readonly type: "hitch";

  /** The rope's subject, unique in the scene. */
  readonly id: string;

  /**
   * The rope's radius, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * The whole rope, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** Where the rope is already made fast, such as the halter's ring. */
  readonly from: IAutoMovieMotionFrameTarget;

  /** What it is tied to: a ring's opening or a bar's middle, +Y its axis. */
  readonly to: IAutoMovieMotionFrameTarget;

  /**
   * Metres of rope left between the two once tied.
   *
   * @exclusiveMinimum 0
   */
  readonly between: number;

  /** The passes in order, each at its own seconds or all at one pace. */
  readonly passes: readonly IAutoMovieMotionMovementHitch.IPass[] | IAutoMovieMotionMovementHitch.IPaced;

  /** How it is undone; it stays tied when absent. */
  readonly release?: IAutoMovieMotionMovementHitch.IRelease;

  /**
   * Flat sRGB swatch; a mid grey when absent.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  readonly color?: string;
}

/** Parts of {@link IAutoMovieMotionMovementHitch}. */
export namespace IAutoMovieMotionMovementHitch {
  /** One part of the rope carried past another. */
  export interface IPass {
    /** The film second the part is taken. */
    readonly start: number;

    /** The film second it is in its place, after `start`. */
    readonly end: number;

    /** What is carried: the free end, or a bight folded in it. */
    readonly carry: "end" | "bight";

    /**
     * What it goes past: what the rope is tied to, both strands that run to it,
     * the loop the passes before have closed, or the bight drawn through that.
     */
    readonly past: "anchor" | "strands" | "loop" | "bight";

    /** How it goes past: through it, across its near side, or behind it. */
    readonly way: "through" | "across" | "behind";
  }

  /** Passes that follow one another without a pause, each as long as the others. */
  export interface IPaced {
    /** The film second the first part is taken. */
    readonly start: number;

    /**
     * The seconds of each pass.
     *
     * @exclusiveMinimum 0
     */
    readonly pass: number;

    /**
     * The passes in order.
     *
     * @minItems 1
     */
    readonly crossings: readonly Omit<IPass, "start" | "end">[];
  }

  /**
   * The free end pulled until the bights run out and the rope comes away. An end
   * passed through a bight is drawn back out of it first.
   */
  export interface IRelease {
    /** The film second of the pull. */
    readonly start: number;

    /** The film second the rope is free, after `start`. */
    readonly end: number;
  }
}
