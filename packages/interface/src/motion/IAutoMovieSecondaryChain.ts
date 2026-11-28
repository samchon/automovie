import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * Data and callback contracts of a secondary-motion chain: a dangling chain,
 * such as a tail, a ponytail, an ear, a strap or an antenna, that lags,
 * overshoots and settles behind the body it hangs from, read as a pure function
 * of time.
 */
export namespace IAutoMovieSecondaryChain {
  /**
   * One segment of the chain, from the previous segment's tip (the chain's
   * `root` for the first) to its own tip.
   */
  export interface IJoint {
    /** The segment's tip at rest in the anchor's frame, metres. */
    tip: IAutoMovieVector3;

    /**
     * The segment's undamped natural frequency, hertz; positive. Higher follows
     * the anchor more tightly.
     */
    frequency: number;

    /**
     * The segment's damping ratio; nonnegative. 1 settles without overshoot,
     * below 1 overshoots and rings, 0 never settles.
     */
    damping: number;

    /**
     * Extra pull along world `-Y`, m/s², beyond what the rest carriage already
     * shows; 0 for a chain whose rest pose already hangs.
     */
    gravity: number;

    /** The segment's collision radius about its tip, metres; nonnegative. */
    radius: number;
  }

  /** A sphere the chain cannot enter, world metres. */
  export interface ISphere {
    /** The discriminator. */
    type: "sphere";

    /** The sphere's centre. */
    centre: IAutoMovieVector3;

    /** Its radius. */
    radius: number;
  }

  /** A capsule the chain cannot enter, world metres. */
  export interface ICapsule {
    /** The discriminator. */
    type: "capsule";

    /** One end of the capsule's axis. */
    from: IAutoMovieVector3;

    /** The other end of its axis. */
    to: IAutoMovieVector3;

    /** Its radius about the axis. */
    radius: number;
  }

  /** A plane whose back the chain cannot enter, world metres. */
  export interface IPlane {
    /** The discriminator. */
    type: "plane";

    /** A point on the plane. */
    point: IAutoMovieVector3;

    /** The unit normal toward the allowed side. */
    normal: IAutoMovieVector3;
  }

  /** A collider the chain cannot enter. */
  export type Collider = ISphere | ICapsule | IPlane;

  /** The chain to prepare, the body it hangs from and the interval it covers. */
  export interface IProps {
    /** The chain's root at rest in the anchor's frame, metres. */
    root: IAutoMovieVector3;

    /** The segments, root to tip. */
    joints: readonly IJoint[];

    /**
     * The world frame the chain hangs from at a film second, such as the bone
     * it is attached to.
     */
    anchor: (seconds: number) => IAutoMovieTransform;

    /**
     * The world frame whose own motion the chain ignores at a film second, its
     * centre space; unit scale. The world when absent, so every acceleration of
     * the anchor drives the chain.
     */
    centre?: (seconds: number) => IAutoMovieTransform;

    /**
     * The world colliders at a film second, resolved in order; none when
     * absent.
     */
    colliders?: (seconds: number) => readonly Collider[];

    /**
     * The first film second the chain responds from, at rest and settled under
     * its gravity alone.
     */
    from: number;

    /**
     * The last film second whose drive is read; after it the chain settles as
     * if its anchor had stopped.
     */
    to: number;

    /**
     * The spacing of the knots the anchor's acceleration is read at, seconds;
     * positive. `AutoMovieEngineMotionSecondary.STEP` when absent.
     */
    step?: number;
  }

  /** One segment's displayed placement. */
  export interface ISegment {
    /** The segment's base, world metres: the previous segment's tip. */
    base: IAutoMovieVector3;

    /** Its tip, world metres. */
    tip: IAutoMovieVector3;

    /**
     * The world rotation that carries the segment from its rigid carriage on
     * the anchor to its displayed direction; applied before the segment's
     * carried world rotation.
     */
    swing: IAutoMovieQuaternion;
  }

  /** The chain's displayed placement at one film second. */
  export interface IPose {
    /** The segments, root to tip. */
    segments: ISegment[];
  }

  /** A prepared chain. */
  export interface IPrepared {
    /**
     * The chain at a film second; the same for repeated and shuffled reads and
     * for any read rate.
     */
    sample: (seconds: number) => IPose;
  }

  /** A prepared chain. */
  export interface ISuccess {
    /** The discriminator. */
    success: true;

    /** The prepared chain. */
    value: IPrepared;
  }

  /** A chain outside the oscillator's domain. */
  export interface IFailure {
    /** The discriminator. */
    success: false;

    /** Which condition the chain breaks. */
    reason: string;
  }
}
