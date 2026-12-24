import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingPace,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { timePath } from "../internal/path-timing/timePath";

/** Let time run along a way that is known in space. */
export namespace AutoMovieKinematicsPathTiming {
  /** What is asked. */
  export interface IProps {
    /**
     * Everything that moves along the way, as curves over the way's own
     * parameter from 0 to 1 in place of seconds, with what each of them bears.
     */
    readonly along: readonly ITrack[];

    /** How time runs. */
    readonly pace: IAutoMovieStagingPace;

    /** Change of the parameter per second at the begin, from the state there. */
    readonly start: number;

    /** Change of the parameter per second at the end. */
    readonly end: number;

    /** Seconds it shall take, or `null` for the least that is possible. */
    readonly duration: number | null;

    /**
     * Parameters that have to be passed at stated seconds after the begin, in
     * rising order. Only a keyed pace has any.
     */
    readonly marks: readonly IMark[];

    /** Places that are passed at rest, in rising order: corners and pauses. */
    readonly rests: readonly IRest[];

    /** Greatest error of a second. */
    readonly tolerance: number;
  }

  /** One curve and its limits. Absent limits do not bound. */
  export interface ITrack {
    /**
     * Values over the parameter. The limits of a place count along its length and
     * those of an attitude along its angle.
     */
    readonly curve: IAutoMovieStagedCurve;

    /** Greatest speed, metres or degrees or units of a channel per second. */
    readonly speed: number | null;

    /** Greatest gain of speed, per second squared. */
    readonly acceleration: number | null;

    /** Greatest loss of speed, per second squared. */
    readonly braking: number | null;

    /** Greatest change of acceleration, per second cubed. */
    readonly jerk: number | null;

    /** The limit of a rig that a number above comes from, for the answer. */
    readonly limit: IAutoMovieStagingOpponentLimit | null;
  }

  /** A parameter with its time. */
  export interface IMark {
    /** Parameter, 0 to 1. */
    readonly at: number;

    /** Seconds after the begin. */
    readonly second: number;

    /** Change of the parameter per second there, or `null` when it is free. */
    readonly rate: number | null;
  }

  /** A place at which the way stands still. */
  export interface IRest {
    /** Parameter, 0 to 1. */
    readonly at: number;

    /**
     * Seconds that it stands there.
     *
     * @minimum 0
     */
    readonly seconds: number;
  }

  /** The timing that was found. */
  export interface ITiming {
    /** Seconds from begin to end. */
    readonly duration: number;

    /**
     * The least seconds that the limits allow, which the solve of the moments
     * takes as a bound.
     */
    readonly least: number;

    /**
     * The greatest seconds that the stated speeds at both ends allow without a stop
     * or a way back, or `null` when nothing bounds them. The solve of the moments
     * takes them as a bound too.
     */
    readonly most: number | null;

    /** The parameter over the seconds since the begin. It never falls. */
    readonly progress: IAutoMovieStagedCurve;

    /** What limits the speed, by interval. The rest of the time nothing does. */
    readonly limited: readonly ILimited[];
  }

  /** A stretch in which one limit is reached. */
  export interface ILimited {
    /** Seconds since the begin. */
    readonly interval: IAutoMovieMotionInterval;

    /** Number of the curve in `along`. */
    readonly track: number;

    /** Which limit. */
    readonly by: "speed" | "acceleration" | "braking" | "jerk";
  }

  /**
   * Find how the parameter runs over time.
   *
   * The way itself is never changed. No limit is exceeded at any time between
   * begin and end, not only at samples. The speed at the begin is the one that
   * is there, so a way that starts out of a motion does not jump. At every place
   * in `rests` the speed is 0. Marks are passed with the least squared acceleration,
   * as long as the parameter does not run back. Where it would, its rate is bounded
   * so that it does not. So between two marks at one place the way stands.
   *
   * The fastest pace has the least duration that was found under all limits. It is
   * exact on a straight way and where a place alone has limits, with a limit of jerk
   * within 1 hundredth there. Elsewhere it may be a little longer than the best, and
   * with a limit of jerk it is not known by how much. The others have the stated
   * duration or, without one, the least at which they keep the limits. A keyed pace
   * holds its marks, so only the time behind the last one is found, and a mark at the
   * end is the duration. A damped pace comes to rest at the end and waits there when
   * it is given more time.
   *
   * A stated duration or mark that the limits forbid is refused as `missed`, with the
   * least duration and the limit that forbids it. A speed at the begin from which the
   * limits cannot be kept is refused too. With a limit of jerk and a speed at both
   * ends a way may have no course for some durations: it is over before, or it nearly
   * stops and takes longer. The refusal names the seconds at both sides, and the
   * caller takes the later ones.
   *
   * A limit of jerk holds between begin and end. It is refused as `conflict` where the
   * bend of a curve jumps, and beside marks at which the acceleration has to step.
   *
   * `least` is known without a second of any moment. So a path is timed once,
   * before the moments are solved, and is timed again for the duration that it
   * was given. The cost grows with the pieces of the curves.
   */
  export function time(props: IProps): IAutoMovieStagingResult<ITiming> {
    return timePath(props);
  }
}
