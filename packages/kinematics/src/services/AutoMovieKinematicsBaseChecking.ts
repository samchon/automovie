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
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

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

    /**
     * Frames that belong to another movement than this one. A frame with the rule `base` is
     * found here by what it says. One that is missing leaves what reads it untested. Absent,
     * no such frame is known.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];

    /**
     * What pushes bodies from outside, for each phase in which something does: influences and what
     * loose things give that hang on them or touch them. Bodies that are borne together take the
     * entries of all of them. The balance stays untested in the seconds in which an influence
     * pushes one that has no entry. Absent, no force is known.
     */
    readonly forces?: readonly IForces[];

    /**
     * What a simulation moves, for each phase in which it does. Its forces on everything else stand
     * in `forces`. Absent, nothing.
     */
    readonly loose?: readonly ILoose[];

    /**
     * The seconds in which each lock with a condition holds. One without an entry holds in none.
     * Absent, nobody knows them, and every such lock stays untested.
     */
    readonly opened?: readonly IOpened[];

    /** Seconds that are looked at. What does not touch them is left out. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * The last look, or `null` for the first one. What reads nothing that moved since
     * then keeps its answer, so the result is the same as with `null`. The staging, the
     * schedule, the reads, what is loose and the seconds of the locks have to be those of that look. The
     * seconds that are looked at begin where they did there and may end earlier. What reaches
     * behind the new end and had a miss is then tested again, because its numbers belong to its whole time.
     */
    readonly last: ILast | null;
  }

  /** What was handed at a look, with what it found. */
  export interface ILast extends Pick<
    IProps,
    "pieces" | "masses" | "wanted" | "tracks" | "forces"
  > {
    /** Its answer. */
    readonly checked: IChecked;
  }

  /** What pushes some bodies over one phase. */
  export interface IForces {
    /** Number of the phase. */
    readonly phase: number;

    /** Numbers of the bodies that it pushes. No body has two entries in one phase. */
    readonly bodies: Int32Array;

    /** The forces and moments other than weight. An empty list says that nothing pushes. */
    readonly applied: readonly AutoMovieKinematicsMassMovement.IApplied[];
  }

  /** When a lock with a condition holds. */
  export interface IOpened {
    /** Number of the lock. */
    readonly statement: number;

    /** Seconds in which its condition is met. They may reach beyond the lock. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** What moves by itself over one phase. */
  export interface ILoose {
    /** Number of the phase. */
    readonly phase: number;

    /** Numbers of the bodies whose root does. Nobody asks for their balance. */
    readonly bodies: Int32Array;

    /** Numbers of the relations whose force the simulation finds. They bear nothing here. */
    readonly relations: Int32Array;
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

    /**
     * Seconds at which a declared way passes sharp corners or pace-acceleration knees, rising.
     * Absent, corners and acceleration knees are read from its curves.
     */
    readonly bends?: Float64Array;
  }

  /** What was found. */
  export interface IChecked {
    /** Everything that is not met, in order of time and then of the statements. */
    readonly violations: readonly IViolation[];

    /** Everything that is met, with how it is known. */
    readonly holds: readonly IHold[];

    /** Statements and limits that could not be tested. */
    readonly untested: readonly IUntested[];

    /**
     * The least that has to be solved, in the order in which it is solved. Empty
     * when nothing is violated.
     */
    readonly spans: readonly IAutoMovieResolvedSpan[];

    /** The answer to each requirement by itself, for the next look. */
    readonly answers: IAnswers;
  }

  /** The answers of a look, in an order that follows from the staging, the schedule and the reads alone. */
  export interface IAnswers {
    /** Those to the limits of the rigs and to the statements. */
    readonly requirements: readonly IAnswer[];

    /** Those to the balance of each group in each phase. */
    readonly supports: readonly IAnswer[];

    /** Those to the distances that were given. They are read anew at every look. */
    readonly clearances: readonly IAnswer[];
  }

  /** What was found for one requirement. */
  export interface IAnswer {
    /** Where it is not met. */
    readonly violations: readonly IMiss[];

    /** Where it is met. */
    readonly holds: readonly IHold[];

    /** Where it could not be tested. */
    readonly untested: readonly IUntested[];
  }

  /** Something that is not met, with what tells more time from another pose. */
  export interface IViolation extends IAutoMovieResolvedViolation {
    /**
     * By how much every way through the same poses passes the limit of a speed or an
     * acceleration, in the unit of `remains`. Above 0 only more time can mend it, and
     * at least by the factor `(limit + certain) / limit` for a speed and by its root for an
     * acceleration. At 0 another pose between two of them may be enough. What the tolerance of
     * time takes away counts as 0. Absent for everything else.
     */
    readonly certain?: number;
  }

  /** A violation with what the choice of a solve reads beside it. */
  export interface IMiss extends IViolation {
    /** What is missing as a count of tolerances. */
    readonly weight: number;

    /** The same in each cell of time that it touches. */
    readonly cells: ICells;

    /**
     * The roots and coordinates that may mend it when no statement says so: all whose
     * movement changes it, and for a balance those of the bodies that are borne.
     */
    readonly reads: readonly IAutoMovieResolvedPart.IUnknown[];
  }

  /**
   * What is missing in each cell of time that a violation touches. A second has 60 of them,
   * counted from second 0. They follow no knot, so two movements of a staging can be
   * compared cell by cell.
   */
  export interface ICells {
    /** Number of the first one. */
    readonly first: number;

    /** The greatest miss in each from there on, as a count of tolerances. */
    readonly weights: Float64Array;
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
   * locks, ranges, couplings, limits of speed, the balance, the given distances and
   * speeds that jump where nothing strikes, holds or lets go.
   * What is a cubic of the coordinates, such as a range, is told exactly over all the time.
   * Everything else is read at the knots, in the middle between two and at no two seconds farther
   * apart than one picture of a film with 30 in a second, and is told as `samples`. What stands
   * still is read at both ends of its rest alone. What comes and goes between two readings is not
   * found.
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
   * is left, and what a correction has broken is found like anything else. With the last
   * look it compares the curves itself, and tests over all its time each requirement of
   * which something moved. The
   * choice depends on the joints and on counts of operations, never on a clock or
   * a machine. The cost grows with the pieces of the curves times the statements
   * that read them.
   */
  export function check(props: IProps): IAutoMovieStagingResult<IChecked> {
    return checkMovement(props);
  }
}
