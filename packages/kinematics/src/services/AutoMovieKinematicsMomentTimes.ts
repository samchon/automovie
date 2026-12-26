import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { orderTied } from "../internal/moment-times/orderTied";
import { solveMoments } from "../internal/moment-times/solveMoments";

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

    /**
     * How many of the durations are declared. Those behind them were found while the movement
     * was worked out, the earliest first, and give way before every declared one. Absent, all
     * are declared.
     */
    readonly declared?: number;

    /** Seconds within which two times are one. */
    readonly tolerance: number;

    /**
     * Every event, and the own moment of every choice that waits for its condition. One
     * that is still open is handed over as one that never comes, because the plan up to
     * it is the same. A choice that was decided comes at the planned second.
     */
    readonly events: readonly IEvent[];

    /**
     * Wanted seconds that the poses decide: those of a distance, and those in which
     * a stated speed comes about when nothing else is wanted. A distance without an
     * entry counts as that of its measured case.
     */
    readonly wanted: readonly IWanted[];

    /** Statements that a moment calls off, so that they press on nothing after it. */
    readonly cuts: readonly ICut[];

    /**
     * Who names which moments. The end of the staging does not press a moment that only called-off
     * statements name. Absent, it presses every one that no such statement owns.
     */
    readonly readers?: readonly IReader[];

    /** What has passed in an earlier plan. Absent or `null`, nothing has. */
    readonly past?: IPast | null;
  }

  /** Seconds that are played already, so that nothing plans them again. */
  export interface IPast {
    /** The second up to which everything has passed. */
    readonly second: number;

    /**
     * The second of each moment. One behind `second`, and one that is not a number, has
     * not passed and is planned.
     */
    readonly seconds: Float64Array;

    /** What the earlier answer lists as `curved`, for durations that have begun. */
    readonly curved: readonly IWanted[];
  }

  /** One statement that may be called off. */
  export interface ICut {
    /** Number of the moment that calls it off. */
    readonly moment: number;

    /** Number of its first moment. */
    readonly from: number;

    /** Number of its last moment. */
    readonly to: number;

    /** Earlier moment at which an approach to the statement begins, when distinct from `from`. */
    readonly begins?: number;
  }

  /** One statement, or anything else that needs the moments that it names. */
  export interface IReader {
    /** Numbers of the moments that it names. */
    readonly moments: readonly number[];

    /** Numbers of the moments that call it off. Empty, nothing does. */
    readonly cuts: readonly number[];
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
  export interface ITimes extends IPlan {
    /**
     * The plan that holds until something that has begun is called off, or `null` when nothing
     * is. A movement that knows nothing of its end goes on by these seconds up to then.
     */
    readonly before: IBefore | null;
  }

  /** A plan with the moment that ends it. */
  export interface IBefore extends IPlan {
    /** Number of the moment that calls off the first statement in force. */
    readonly moment: number;
  }

  /** The seconds of one plan. */
  export interface IPlan {
    /** The second of each moment. Not a number for one that never comes. */
    readonly seconds: Float64Array;

    /** Preferred durations that gave way, and those that an event left no time for. */
    readonly missed: readonly IAutoMovieResolvedSchedule.IMiss[];

    /**
     * Numbers of durations that a limit of a body alone decides, because nobody wanted
     * any. The movement is then the hardest effort, which is worth a warning.
     */
    readonly hurried: Int32Array;

    /**
     * Numbers of the durations that are not met, rising: those that were left out because
     * the others exclude them, and those that an event left no time for. Every other bound
     * holds within the tolerance.
     */
    readonly unmet: Int32Array;

    /** The seconds that curves wanted, each read where its duration begins. */
    readonly curved: readonly IWanted[];
  }

  /**
   * Find seconds that meet every bound and come nearest to every preference.
   *
   * Bounds give way to nothing but each other. They come first, then what is preferred, and then what only
   * a limit bounds becomes as short as it may. A later one never costs an earlier one
   * anything. Among the times that the bounds allow, the greatest change of a preferred
   * duration in proportion to it is least, then the next greatest, and so on. So one
   * set of times is the answer, whatever the order of the lists.
   *
   * An event and a moment that calls something off change nothing before them: every
   * earlier second stays as it was planned without them, and the rest is planned
   * again. A moment that is counted back from an event cannot come before it. It comes
   * with the event, and its duration is listed as missed.
   *
   * What will be called off need not end within the staging, not even in the plan before the call.
   * So the end of the staging hurries nothing that only such statements need.
   *
   * Seconds are always found. Of bounds that contradict each other one is left out and missed
   * by as little as can be: first the limit of a body and what was found, then that something ends
   * within the staging, then what is stated last. The answer is then a failure with these seconds, and
   * its `conflict` names every statement and limit of the ring, the seconds that are missing in
   * it and the bound that is not met. Each bound is met within the tolerance, so a ring that
   * misses less is no contradiction. A search that finds no rest is told as `undecided`,
   * with its nearest seconds.
   *
   * A moment that waits for one that never comes never comes either. What it would have ended
   * lasts to the end of the staging.
   *
   * What lasts when it is called off was not planned to end there. `before` holds the plan in
   * which it does not, for the first such call that has not passed. Every second up to that
   * call is the same in both.
   *
   * What has passed stands to the last bit, whatever a bound asks of it. A duration that lies
   * in it is only measured: it is listed as missed or unmet when it is, and has no finding,
   * since the plan that gave these seconds has told it. An event and a moment that calls
   * something off count as taken when their moments have passed.
   *
   * What the poses decide is read once for each call, so the caller asks again when
   * it has changed.
   *
   * The cost grows with the moments times the durations.
   */
  export function solve(
    props: IProps,
  ): IAutoMovieStagingResult<ITimes, ITimes> {
    return solveMoments(props);
  }

  /** What is asked about an order. */
  export interface IOrderProps extends Pick<IProps, "moments" | "durations"> {
    /** Numbers of the moments, in the order in which they are listed. */
    readonly listed: readonly number[];
  }

  /**
   * Bring listed moments into the order of time, as far as it is known before any solve.
   *
   * Moments that stand at a fixed distance from each other are told apart by it, whatever the list
   * says. Between others the order of the list counts.
   *
   * @returns Places in the list, in the order of time.
   */
  export function order(props: IOrderProps): readonly number[] {
    return orderTied(props);
  }
}
