import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";

/**
 * A body's joint ranges, the one source every fit and every check reads, and a
 * narrowing of them over a window (`AutoMovieMotionHumanLimits`).
 *
 * A spherical joint is bounded by a swing region and a twist interval
 * (swing-twist decomposition, Dobrowolski 2015; swing reach cones, Baerlocher
 * and Boulic 2001). A hinge is bounded by one interval. Any axis may be
 * locked. Angles are clinical degrees on the joint's own axes.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanLimits {
  /** Each joint's range, by bone; a bone absent here is free. */
  joints: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
  >;
}

/** Companion types of {@link IAutoMovieMotionHumanLimits}. */
export namespace IAutoMovieMotionHumanLimits {
  /** One joint's range on its three clinical axes. */
  export interface IJoint {
    /** Flexion (+) and extension (−), degrees. */
    flexion: IRange;

    /** Abduction (+) and adduction (−), degrees. */
    abduction: IRange;

    /** Twist about the bone, degrees. */
    twist: IRange;
  }

  /**
   * One axis's range in degrees. A locked axis has `minimum` equal to
   * `maximum`; a free one is `-Infinity` to `Infinity`.
   */
  export interface IRange {
    /** The least angle, degrees. */
    minimum: number;

    /** The greatest angle, degrees. */
    maximum: number;
  }

  /**
   * Joint ranges narrowed over a window: a cast, a tight sleeve, an injury.
   *
   * @template Instant The instants the phases name.
   */
  export interface INarrow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The narrowed ranges, by bone; each must lie within the body's own. */
    joints: Readonly<Partial<Record<AutoMovieHumanoidBone, IJoint>>>;

    /** The instant the narrowing begins. */
    start: Instant;

    /** The instant it ends. */
    end: Instant;
  }
}
