import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Give every moment its second. */
export namespace AutoMovieKinematicsMomentTimes {
  /** What is asked. */
  export interface IProps {
    /** The moments. Number 0 is the begin and stands at 0 seconds. */
    readonly moments: readonly IAutoMovieResolvedMoment[];

    /**
     * Every bound between them: those of the author and those that the needed
     * times of paths and the limits of the rigs add.
     */
    readonly durations: readonly IAutoMovieResolvedDuration[];

    /** Seconds within which two times are one. */
    readonly tolerance: number;

    /** What is known of the moments that wait for an event. */
    readonly events: readonly IEvent[];

    /**
     * Wanted seconds that the poses decide: those of a distance, and those in which
     * a stated speed comes about when nothing else is wanted. A distance without an
     * entry counts as that of its measured case.
     */
    readonly wanted: readonly IWanted[];
  }

  /** The seconds that are wanted for one duration. */
  export interface IWanted {
    /** Number of the duration. */
    readonly duration: number;

    /** Seconds. */
    readonly seconds: number;
  }

  /** The answer of one event. */
  export interface IEvent {
    /** Number of the moment. */
    readonly moment: number;

    /** The second at which it happened, or `null` when it never comes. */
    readonly second: number | null;
  }

  /** The seconds that were found. */
  export interface ITimes {
    /** The second of each moment. Not a number for one that never comes. */
    readonly seconds: Float64Array;

    /** Preferred durations that gave way. */
    readonly missed: readonly IAutoMovieResolvedSchedule.IMiss[];
  }

  /**
   * Find seconds that meet every bound and come nearest to every preference.
   *
   * Bounds never give way. They come first, then what is preferred, then the wish
   * to be short, and a later one never costs an earlier one anything. Among the
   * times that the bounds allow, the greatest change of a preferred duration in
   * proportion to it is least, then the next greatest, and so on. So one set of
   * times is the answer, whatever the order of the lists.
   *
   * Bounds that contradict each other are refused as `conflict`. The finding
   * names every statement and limit of one ring and the seconds that are missing
   * in it. Each bound is met within the tolerance, so a ring that misses less is no
   * contradiction. A moment that waits for one that never comes never comes either.
   * What it would have ended lasts to the end of the staging.
   *
   * What the poses decide is read once for each call, so the caller asks again when
   * it has changed.
   *
   * The cost grows with the moments times the durations.
   */
  export function solve(props: IProps): IAutoMovieStagingResult<ITimes> {
    // @todo Solve the bounds as differences of times, find a contradicting ring
    // with its members, then draw the free times to the preferred durations.
    // Everything after it needs seconds.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMomentTimes.solve", props);
  }
}
