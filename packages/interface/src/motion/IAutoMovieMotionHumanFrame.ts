import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/**
 * A performer's horizontal frame: an origin in world metres and a yaw in
 * degrees about +Y. Zero faces +Z; local x is the performer's left, y is up and
 * z is forward.
 */
export interface IAutoMovieMotionHumanFrame {
  /** Origin, world metres. */
  origin: IAutoMovieVector3;

  /** Heading about +Y, degrees. */
  yaw: number;
}

/** The props of `AutoMovieMotionHumanFrame`'s readers. */
export namespace IAutoMovieMotionHumanFrame {
  /** A frame target read at one second. */
  export interface IAt {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    seconds: number;

    /**
     * The acting performer's posture so far, at a second since the action's
     * start: the reader its own body targets are read on. Its carrier's
     * posture, or its entry posture held, when absent.
     */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;

    /**
     * Seconds earlier another performer's pose is read: a reaction delay. None
     * when absent; never applied to the acting performer or to a prop.
     */
    delay?: number;
  }

  /** A frame target expressed in another target's frame at one second. */
  export interface IRelative {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** The target whose frame it is expressed in. */
    in: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    seconds: number;

    /** The acting performer's posture so far, as {@link IAt.before}. */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;
  }

  /**
   * A ray cast onto a body's colliders at one second: where a hand laid on
   * the trunk, a cheek on a shoulder or a palm on a partner's back meets the
   * skin.
   */
  export interface IHit {
    /** The performer whose body is hit; the acting performer when absent. */
    entity?: string;

    /** The ray's start, world metres; outside the body. */
    from: IAutoMovieVector3;

    /** The ray's direction, world; any non-zero vector. */
    direction: IAutoMovieVector3;

    /** The ray's length, metres, positive; 1 when absent. */
    distance?: number;

    /**
     * The links whose colliders the ray may meet (`AutoMovieHumanoidBone`s);
     * every collider of the body when absent.
     */
    links?: readonly AutoMovieHumanoidBone[];

    /** Seconds since the action's start. */
    seconds: number;

    /** The acting performer's posture so far, as {@link IAt.before}. */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;

    /** A reaction delay for another performer, as {@link IAt.delay}. */
    delay?: number;
  }

  /** A legacy target parameter to convert to a frame target. */
  export interface IOf {
    /** The legacy target. */
    target: IAutoMovieMotionTarget;

    /**
     * `entry` yaws a floor frame (a world point) to the acting performer's
     * entry heading; the world's axes when absent.
     */
    facing?: "entry";
  }
}
