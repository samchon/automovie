import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";

/**
 * Drivers that follow the one ahead, change lanes and obey signals.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingDriven {
  /** Driving by headway. */
  readonly type: "driven";

  /**
   * The lanes.
   *
   * @minItems 1
   */
  readonly lanes: readonly IAutoMovieMotionSpacingDriven.ILane[];

  /** The vehicles. */
  readonly vehicles: readonly IAutoMovieMotionSpacingDriven.IVehicle[];

  /** The signals; none when absent. */
  readonly signals?: readonly IAutoMovieMotionSpacingDriven.ISignal[];

  /** The spans lanes share; none when absent. */
  readonly crossings?: readonly IAutoMovieMotionSpacingDriven.ICrossing[];

  /** First film second. */
  readonly start: number;

  /** Last film second, after `start`. */
  readonly end: number;

  /** Seconds between the planned keys; 0.1 when absent. */
  readonly step?: number;

  /** The seed that varies each driver's figures; none vary when absent. */
  readonly seed?: string;

  /** The spread of those figures, a share of each; 0.1 when absent. */
  readonly spread?: number;
}

/** The street of {@link IAutoMovieMotionSpacingDriven}. */
export namespace IAutoMovieMotionSpacingDriven {
  /** One lane. */
  export interface ILane {
    /** The lane's id. */
    readonly id: string;

    /** Its centreline in the way of travel. The trajectory's timing is unused. */
    readonly trajectory:
      | IAutoMovieMotionTrajectory.ITrajectory
      | IAutoMovieMotionTrajectory.ITimed;

    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Speed limit, metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly limit: number;

    /** The lane to its left a vehicle may change to. */
    readonly left?: string;

    /** The lane to its right a vehicle may change to. */
    readonly right?: string;

    /** The lanes it leads into; a vehicle leaves the scene when absent. */
    readonly next?: readonly string[];
  }

  /** One vehicle at its entry. */
  export interface IVehicle {
    /** The vehicle's id. */
    readonly id: string;

    /** The lane it starts in. */
    readonly lane: string;

    /** Its front's distance along the lane, metres. */
    readonly distance: number;

    /**
     * Metres per second.
     *
     * @minimum 0
     */
    readonly speed: number;

    /** The film second it enters. */
    readonly start: number;

    /**
     * Front to rear, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /** The lanes it takes at successive forks; the first when absent. */
    readonly route?: readonly string[];

    /** The speed it wants, as a share of the limit; 1 when absent. */
    readonly haste?: number;

    /** Its driving figures; a car's (Treiber 2000, Kesting 2007) when absent. */
    readonly driver?: IAutoMovieMotionSpacingDriven.IDriver;
  }

  /** Car-following and lane-change figures. */
  export interface IDriver {
    /**
     * Time gap kept, seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly headway: number;

    /**
     * Least standing gap, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly gap: number;

    /**
     * Greatest acceleration, metres per second squared.
     *
     * @exclusiveMinimum 0
     */
    readonly acceleration: number;

    /**
     * Comfortable braking, metres per second squared.
     *
     * @exclusiveMinimum 0
     */
    readonly braking: number;

    /**
     * How much the others' slowing weighs in a lane change.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly politeness: number;

    /** The gain that makes a change worth it, metres per second squared. */
    readonly threshold: number;

    /** The hardest braking a change may force, metres per second squared. */
    readonly safe: number;

    /**
     * Seconds a lane change takes.
     *
     * @exclusiveMinimum 0
     */
    readonly change: number;
  }

  /** A signal at a lane's stop line. */
  export interface ISignal {
    /** The lane. */
    readonly lane: string;

    /** The stop line's distance along the lane, metres. */
    readonly distance: number;

    /**
     * Its lights in film order, each shown until the next.
     *
     * @minItems 1
     */
    readonly lights: readonly ILight[];
  }

  /** One light of a signal. */
  export interface ILight {
    /** The film second it comes on. */
    readonly time: number;

    /** The light shown. */
    readonly color: "green" | "yellow" | "red";
  }

  /** A crossing entered by one direction at a time. */
  export interface ICrossing {
    /** The lanes' spans that meet there. */
    readonly spans: readonly ISpan[];

    /** Whether a lane yields to the ones listed before it. */
    readonly priority: boolean;
  }

  /** A span of a lane. */
  export interface ISpan {
    /** The lane. */
    readonly lane: string;

    /** Where it begins, metres along the lane. */
    readonly from: number;

    /** Where it ends, metres. */
    readonly to: number;
  }
}
