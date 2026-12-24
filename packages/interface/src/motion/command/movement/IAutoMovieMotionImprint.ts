import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/**
 * Marks a movement's feet or wheels press into the ground it stands on. They
 * stay after the load leaves them.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionImprint {
  /** Pressed ground. */
  readonly type: "imprint";

  /** The movement that presses. */
  readonly source: IAutoMovieMotionMovement;

  /** How the ground yields. */
  readonly material: IAutoMovieMotionImprint.IMaterial;

  /** The stances or wheel sections that press, in film order. */
  readonly contacts: readonly (IAutoMovieMotionImprint.IStance | IAutoMovieMotionImprint.IWheel)[];
}

/** Material and contacts of {@link IAutoMovieMotionImprint}. */
export namespace IAutoMovieMotionImprint {
  /** A uniformly compliant material with a fixed sample spacing. */
  export interface IMaterial {
    /** Penetration per pascal, m/Pa; 0 for rigid ground. */
    readonly compliance: number;

    /** Greatest penetration below the original ground, metres. */
    readonly depth: number;

    /**
     * Fraction of displaced volume kept by compression.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly compression: number;

    /**
     * Greatest slope of the displacement, degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    readonly repose: number;

    /** Spacing of the XZ sample grid rooted at world zero, metres. */
    readonly spacing: number;
  }

  /** What every contact presses with. */
  export interface IPress {
    /**
     * Constant vertical load, newtons.
     *
     * @minimum 0
     */
    readonly load: number;

    /** The grid-aligned XZ outline around the contact point, world metres. */
    readonly outline: readonly IAutoMovieVector3[];
  }

  /** A press over one whole stance of a legged movement. */
  export interface IStance extends IPress {
    /** The stance's index in the movement's ordered footfalls. */
    readonly stance: number;
  }

  /**
   * A press over one placed contact window of a person, such as a foot's
   * support, from the window's start to its end.
   */
  export interface ISupport extends IPress {
    /** The performer that makes the contact. */
    readonly subject: string;

    /** The window's `id` among the performance's placed contacts. */
    readonly contact: number;
  }

  /** A press of one wheel over a half-open film interval. */
  export interface IWheel extends IPress {
    /** The wheel's spin link. */
    readonly wheel: string;

    /** The film second the section is pressed. */
    readonly start: number;

    /** The film second its load ends. */
    readonly end: number;
  }
}
