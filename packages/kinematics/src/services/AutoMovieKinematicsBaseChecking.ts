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
  IAutoMovieStagingOutcomeUndecided,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ICubicEvidence } from "../internal/least-work/ICubicEvidence";
import type { IPartFaults } from "../internal/least-work/IPartFaults";
import type { IPreparedCheck } from "../internal/least-work/IPreparedCheck";
import { checkMovement } from "../internal/least-work/checkMovement";
import { prepareCheck } from "../internal/least-work/prepareCheck";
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
    readonly masses: readonly IMass[];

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
     * Impacts that no edge of a relation tells: a goal that brings one thing against another one, and two bodies
     * that a movement has shown to touch. There a speed may change at once. Absent, none is known.
     */
    readonly blows?: readonly IBlow[];

    /**
     * The seconds in which each lock with a condition holds. One without an entry holds in none.
     * Absent, nobody knows them, and every such lock stays untested.
     */
    readonly opened?: readonly IOpened[];

    /** Seconds that are looked at. What does not touch them is left out. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * The last look, or `null` for the first one. What reads nothing that moved since
     * then keeps its answer, so the result is the same as with `null`. It may be a look at other
     * seconds or at statements that say something else. Then only what comes before the first second
     * that changed can stand, where the statements and bodies that it reads say the same. What reaches
     * behind the end of this look and had a miss is tested again, because its numbers belong to its whole time.
     */
    readonly last: ILast | null;

    /**
     * Looks of another play, such as that before an edit, in the order in which they are asked. They spare
     * what `last` spares, for everything that they saw move alike, and the result has the same bits with
     * them. Their bodies and statements need the same numbers. Absent, there was none.
     */
    readonly beside?: readonly ILast[];

    /**
     * What `prepare` has made of this staging, its reads and its seconds, for whoever tests several
     * movements of it. Absent, it is made here. The answer is the same.
     */
    readonly prepared?: IPrepared;

    /**
     * When true, omit support/balance reading (`answers.supports` stays empty). Used internally
     * for intermediate correction looks whose span choice and stronger-rank comparison do not
     * depend on balance.
     */
    readonly skipSupports?: boolean;
  }

  /** What every movement of one staging is asked at one set of seconds. */
  export type IPrepared = IPreparedCheck;

  /** What was handed at a look, with what it found. */
  export interface ILast extends Pick<
    IProps,
    "staging" | "schedule" | "pieces" | "masses" | "wanted" | "tracks" | "forces" | "loose" | "blows" | "interval"
  > {
    /** Its answer. */
    readonly checked: IChecked;

    /**
     * The answers of the look from which it began, or `null` for a first one. Another play keeps its balances
     * only with them. Absent, they are not known.
     */
    readonly before?: IAnswers | null;

    /**
     * Bodies kept unchanged from the prior edition whose final balance answers in this look already
     * stand as produced by a fresh play. Absent for intermediate looks or edited bodies.
     */
    readonly keptBodies?: ReadonlySet<number>;

    /**
     * The last look that read the balance, or `null` where none did, for a look with `skipSupports`. The next
     * one goes on from its balances and from everything else in this look. Absent, this look read the balance.
     */
    readonly supported?: ILast | null;
  }

  /** The movement of a common mass, with what it decides. */
  export interface IMass extends IAutoMovieResolvedMass {
    /**
     * Whether the roots of its bodies follow it. Where they do not, it only tells how what bears
     * the bodies shares their weight, and something else decides the roots. Absent, they follow it.
     */
    readonly leads?: boolean;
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

  /** Two bodies that strike each other. */
  export interface IBlow {
    /** The second. */
    readonly second: number;

    /** Numbers of both bodies, or of the one that strikes the world. */
    readonly bodies: readonly number[];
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
    /** Raw polynomial extrema for a report on these same pieces. Absent without a check. */
    readonly ranges?: readonly ICubicEvidence[];

    /** Everything that is not met, in order of time and then of the statements. */
    readonly violations: readonly IViolation[];

    /** Statements and limits that could not be tested. Passing samples can still leave unproved gaps in the answers. */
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

    /** Where it could not be tested. Gaps between passing readings of a contact or a balance without a proof appear in parts. */
    readonly untested: readonly IUntested[];

    /** The same over each part between two knots, rising. The next look tests only those that changed. Absent, all of the time counts as one. */
    readonly parts?: readonly IPartFaults[];

    /** What it answers, by which the next look finds it. Absent where nothing was asked. */
    readonly asked?: IAsked;

    /** The contacts of which a balance was read. Absent for everything else. */
    readonly contacts?: readonly AutoMovieKinematicsMassMovement.IContact[];
  }

  /** What an answer answers. */
  export interface IAsked {
    /** Current statement number for a contact with unproved gaps. */
    readonly statement?: number;

    /** Names the statement or limit and what is asked of it. No two answers of a list share one. */
    readonly name: string;

    /** Seconds in which it is asked, whether a look reaches them or not. */
    readonly interval: IAutoMovieMotionInterval;

    /** Times whose state every second of the answer reads. */
    readonly anchors: readonly IAutoMovieMotionInterval[];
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

    /**
     * Subset of `reads` permitted to move to correct this violation (e.g. roots and
     * mass/contact-contributing coordinates for support misses). Absent, all of `reads`.
     */
    readonly writes?: readonly IAutoMovieResolvedPart.IUnknown[];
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

  /** A requirement that could not be tested. */
  export interface IUntested {
    /** The statement or limit. */
    readonly of: IAutoMovieStagingOpponent;

    /** Seconds that are open. */
    readonly interval: IAutoMovieMotionInterval;

    /** What is missing. */
    readonly missing: string;

    /** A proven local comparison that cannot be placed on the motion clock. */
    readonly local?: IAutoMovieStagingOutcomeUndecided.ILocal;
  }

  /**
   * Test a movement over all its time and choose the fewest solves that mend it.
   *
   * It looks at relations with the speeds of their touches, goals, ways, moved frames,
   * locks, ranges, couplings, limits of speed, the balance, the given distances and
   * speeds that jump where nothing strikes, holds or lets go.
   * What is a cubic of the coordinates, such as a range, is told exactly over all the time.
   * The balance is proved over whole intervals where bounds of the load show that the contacts bear it.
   * A frame goal on a translating root can also close by a cubic bound. Other moving parts are read
   * at knots and midpoints with gaps of at most 1/30 s. For a held relation the values and rates at
   * those readings can bound keyed places and turns, constant ranges and heights above a plane.
   * The search bisects gaps
   * left open by an applicable load or frame bound, up to the time tolerance or its reading budget.
   * A rest needs only its ends. For non-rolling relations and for the balance each part lists the
   * gaps between passing samples where the proof remains open. These gaps are separate from measured misses.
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
   * look it compares the curves itself, and tests each requirement of which something moved in
   * the parts between two knots in which it did. The
   * choice depends on the joints and on counts of operations, never on a clock or
   * a machine. The cost grows with the pieces of the curves times the statements
   * that read them.
   *
   * @param work Optional observer of this look alone, charged before each part, proof and reading that no
   *   earlier look answers. It is not kept and changes no answer. One that throws leaves no answer.
   */
  export function check(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<IChecked> {
    return checkMovement(props, work);
  }

  /**
   * List what the rigs of a staging and its statements ask at one set of seconds, whatever moves.
   *
   * It holds functions, so it enters no record.
   */
  export function prepare(
    props: Pick<IProps, "staging" | "schedule" | "reads">,
    prior?: IPrepared | null,
  ): IPrepared {
    return prepareCheck(props, prior);
  }
}
