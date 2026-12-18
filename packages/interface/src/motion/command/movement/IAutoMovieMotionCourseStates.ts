import type { IAutoMovieQuaternion } from "../../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A powered body brought through stated states within its limits. */
export interface IAutoMovieMotionCourseStates {
  /** The stated states. */
  readonly type: "states";

  /** The film second of the states' second zero; 0 when absent. */
  readonly start?: number;

  /**
   * The states in time order.
   *
   * @minItems 2
   */
  readonly states: readonly IAutoMovieMotionCourseStates.IState[];

  /** The pull the body works against; none when absent. */
  readonly pull?: IAutoMovieMotionCourseStates.IGravity | IAutoMovieMotionCourseStates.IOrbital;

  /** What the body can do; unlimited where absent. */
  readonly limits?: IAutoMovieMotionCourseStates.ILimits;
}

/** States, pulls and limits of {@link IAutoMovieMotionCourseStates}. */
export namespace IAutoMovieMotionCourseStates {
  /** One state the body passes or reaches. Absent figures are free. */
  export interface IState {
    /**
     * Seconds since `start`. Absent on the last state to reach it as soon as
     * the limits allow.
     */
    readonly time?: number;

    /** Metres. */
    readonly position: IAutoMovieVector3;

    /** Metres per second. */
    readonly velocity?: IAutoMovieVector3;

    /** Its place on a straight approach to `position`; on it when absent. */
    readonly approach?: IApproach;

    /** Its attitude. */
    readonly rotation?: IAutoMovieQuaternion;

    /** Degrees about +Y from +Z toward +X, in place of `rotation`. */
    readonly heading?: number;

    /** Degrees about the body's +X after `heading`. */
    readonly pitch?: number;
  }

  /** A straight approach to a point along its outward axis. */
  export interface IApproach {
    /** The outward unit direction. */
    readonly axis: IAutoMovieVector3;

    /** Metres still to go along it. */
    readonly distance: number;

    /** The closing speed, metres per second. */
    readonly speed: number;
  }

  /** A uniform pull along world -Y. */
  export interface IGravity {
    /** Uniform gravity. */
    readonly type: "uniform";

    /**
     * Metres per second squared; standard gravity when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly gravity?: number;
  }

  /**
   * The relative pull in a circular orbit, in the frame of the body orbiting
   * there with +Y radial and +Z prograde.
   */
  export interface IOrbital {
    /** A target's orbital frame. */
    readonly type: "orbital";

    /** The orbit's angular rate, radians per second. */
    readonly rate: number;
  }

  /** Limits of the body's thrust and turning. */
  export interface ILimits {
    /** Least thrust acceleration, metres per second squared. */
    readonly minimum?: number;

    /** Greatest thrust acceleration, metres per second squared. */
    readonly maximum?: number;

    /** Greatest tilt of the thrust from vertical, degrees. */
    readonly tilt?: number;

    /** Greatest turning speed, degrees per second. */
    readonly rate?: number;

    /** Greatest change of turning speed, degrees per second squared. */
    readonly acceleration?: number;

    /** Greatest turning jerk, degrees per second cubed. */
    readonly jerk?: number;
  }
}
