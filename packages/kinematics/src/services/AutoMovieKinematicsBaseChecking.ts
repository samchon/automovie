import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedViolation,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { checkMovement } from "../internal/least-work/checkMovement";

/** Find where a movement does not meet what is asked, and the least that mends it. */
export namespace AutoMovieKinematicsBaseChecking {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /**
     * The movement of every body as it would be played, with every correction that
     * was already found folded in.
     */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** The movements of the common masses that were found. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /**
     * What is known of the distances between the bodies, for every pair that was
     * tested. A pair without an entry counts as untested.
     */
    readonly clearances: readonly IAutoMovieResolvedClearance[];

    /**
     * Where frames have to be over time: those that a way leads and those that additions
     * move. One that is missing leaves its statement untested.
     */
    readonly wanted: readonly IWanted[];

    /** Seconds that are looked at. What does not touch them is left out. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * What has changed since the last look, or `null` for the first one. Only what
     * reads it is tested again.
     */
    readonly changed: readonly IChange[] | null;
  }

  /** Where one frame has to be. */
  export interface IWanted {
    /** Number of the path, or of the first addition that moves the frame. */
    readonly statement: number;

    /** Number of the frame in the list of the addition, 0 for a path. */
    readonly target: number;

    /** Its place in the world, or `null` when it is open. */
    readonly place: IAutoMovieStagedCurve | null;

    /** Its attitude in the world, or `null` when it is open. */
    readonly attitude: IAutoMovieStagedCurve | null;
  }

  /** Something that moved otherwise than before. */
  export interface IChange {
    /** The roots and coordinates of one body. */
    readonly unknown: IAutoMovieResolvedPart.IUnknown;

    /** Seconds in which they differ. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** What was found. */
  export interface IChecked {
    /** Everything that is not met, in order of time and then of the statements. */
    readonly violations: readonly IAutoMovieResolvedViolation[];

    /** Everything that is met, with how it is known. */
    readonly holds: readonly IHold[];

    /** Statements and limits that could not be tested. */
    readonly untested: readonly IUntested[];

    /**
     * The least that has to be solved, in the order in which it is solved. Empty
     * when nothing is violated.
     */
    readonly spans: readonly IAutoMovieResolvedSpan[];
  }

  /** A requirement that is met over an interval. */
  export interface IHold {
    /** The statement or limit. */
    readonly of: IAutoMovieStagingOpponent;

    /** Seconds in which it holds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Whether it holds at every second by a bound, or was only read at some. */
    readonly by: "proof" | "samples";
  }

  /** A requirement that could not be tested. */
  export interface IUntested {
    /** The statement or limit. */
    readonly of: IAutoMovieStagingOpponent;

    /** Seconds that are open. */
    readonly interval: IAutoMovieMotionInterval;

    /** What is missing. */
    readonly missing: string;
  }

  /**
   * Test a movement over all its time and choose the fewest solves that mend it.
   *
   * It looks at relations with the speeds of their touches, goals, ways, moved frames,
   * locks, ranges, couplings, limits of speed, the balance and the given distances.
   * Between two seconds it bounds what can happen, so a
   * violation that begins and ends between two samples is found too. Where a bound
   * cannot decide after its halvings, the time counts as violated.
   *
   * A span holds the violations of one connected group and every statement that
   * their correction could disturb. Its unknowns are all that the violated statements
   * read, that nothing else places and that the base lets go, with all that the other
   * statements connect to them. No solve and no miss changes them, so a small edit of a
   * target moves no other joints than before. Its seconds are the targets, both ends of
   * each contact and the bends of a declared way. Its time is that of the violations
   * with the growth and the fading that the base or the limits of the rig ask for.
   *
   * Without a base every second of a change is violated, so the spans cover the
   * whole time and the unknowns are all that the statements let move. So one form
   * of work serves a movement from a base and one from relations alone.
   *
   * It moves nothing. The same call on a corrected movement tells whether anything
   * is left, and what a correction has broken is found like anything else. The
   * choice depends on the joints and on counts of operations, never on a clock or
   * a machine. The cost grows with the pieces of the curves times the statements
   * that read them.
   */
  export function check(props: IProps): IAutoMovieStagingResult<IChecked> {
    // @todo Test the balance while a force from outside acts, the coordinate at a stated rate
    // under a pace that is not even, and a lock with a condition. Nobody gives that force, that
    // pace or the times of that condition as curves, so all three are named as untested.
    return checkMovement(props);
  }
}
