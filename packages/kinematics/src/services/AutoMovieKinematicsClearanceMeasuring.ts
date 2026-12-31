import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { IMovementGround } from "../internal/clearance-measuring/IMovementGround";
import { joinSolids } from "../internal/clearance-measuring/joinSolids";
import { measureClearances } from "../internal/clearance-measuring/measureClearances";
import { prepareReader } from "../internal/clearance-measuring/prepareReader";
import { prepareSolids } from "../internal/clearance-measuring/prepareSolids";
import type { IBodyCurves } from "../internal/staged-motion/IBodyCurves";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

/**
 * Tell what every two links have to keep, and whether a movement keeps it.
 *
 * One table decides the gap of a pair, and the report reads the same one. So a movement that is
 * mended here is not found again there.
 */
export namespace AutoMovieKinematicsClearanceMeasuring {
  /** A movement with what says which distances count. */
  export interface IMovement {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The movement of every body as it would be played. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** What `prepare` has found for the rigs of its bodies. */
    readonly prepared: IPrepared;

    /**
     * What all movements of this staging at these seconds have in common, where somebody measures
     * several of them. Absent, it is found for this one.
     */
    readonly ground?: IMovementGround;

    /**
     * Original meeting numbers in order when the only other statements are
     * resolved instants and measure goals. Absent for a general staging.
     */
    readonly meetings?: readonly number[];
  }

  /** What follows from the rigs of all bodies alone. */
  export interface IPrepared {
    /** The solids of all links, body behind body in the order of the rigs. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /** Number of the first link of each body among them. */
    readonly first: Int32Array;

    /** What the rig of each body states between its own solids. */
    readonly rules: readonly (readonly IRule[])[];
  }

  /** A relation that a rig states between its own solids. */
  export interface IRule {
    /** Whether both groups keep a distance, or the first one stays inside the second. */
    readonly type: "apart" | "inside";

    /** One group. */
    readonly a: IParts;

    /** The other group. */
    readonly b: IParts;

    /** Metres. */
    readonly gap: number;

    /** Greatest error that counts as met, metres. */
    readonly tolerance: number;
  }

  /** Parts of a rig by their numbers. */
  export interface IParts {
    /** Whole links. */
    readonly links: readonly number[];

    /** Single solids in the order of the rig. */
    readonly solids: readonly number[];
  }

  /** What is measured. */
  export interface IProps extends IMovement {
    /** The bodies whose movement is looked at. Each pair has one of them at least. */
    readonly moving: readonly ISpan[];

    /**
     * Bodies whose movement is not found yet. A pair with one of them is left out, because
     * whoever finds that movement looks at the pair.
     */
    readonly later: readonly ISpan[];

    /**
     * An earlier look at the same staging, or `null`. A pair that was looked at there and whose links
     * have not moved to each other may supply a lower bound. The ordered observations of a
     * search stand only when its entire placement and pose budget are the same.
     */
    readonly last: ILast | null;

    /**
     * The most recent complete search of this play when the intervening
     * step needed only box bounds. It can supply a whole ordered search,
     * never individual bounds or a subset of its observations.
     */
    readonly lastSearch?: ILast;

    /**
     * Complete search at this same point of the previous edition when a
     * different local search is also available. Its rows stay together.
     */
    readonly besideSearch?: ILast;
  }

  /** A time of one body. */
  export interface ISpan {
    /** Number of the body. */
    readonly body: number;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** An earlier look. */
  export interface ILast extends Pick<
    IProps,
    "schedule" | "pieces" | "moving" | "later"
  > {
    /** Staging edition of a complete look, required to replay its findings. */
    readonly staging?: IAutoMovieResolvedStaging;

    /** What was found. */
    readonly measured: IMeasurements;

    /** Findings that accompany this answer when the same look is used again. */
    readonly findings?: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
  }

  /** A result for two links, with the original readings where several were joined. */
  export interface IMeasured extends IUnitMeasurement {
    readonly parts?: readonly IUnitMeasurement[];
  }

  /** A distance and the question that produced it, when available for another look. */
  export interface IUnitMeasurement extends IDuty {
    /** The distance. */
    readonly clearance: IAutoMovieResolvedClearance;

    /** Absent on a finding without a reusable measurement. */
    readonly proof?: IPairProof;
  }

  /** A shared budget belongs to the complete result, never to one link in isolation. */
  export interface IMeasurements extends ReadonlyArray<IMeasured> {
    /** Filtering or copying individual readings loses permission to replay a shared search. */
    readonly searches?: ReadonlyMap<IPairProof, ISearchEntry>;
  }

  /** Position of a unit pair in one complete search, before any link readings were joined. */
  export interface ISearchEntry {
    readonly search: IPairSearch;
    readonly pair: number;
  }

  /** The ordered placement behind a shared search for every breach, including each carrier. */
  export interface IPairSearch {
    /** Number of pairs sharing the cuts and the per-slack pose budgets. */
    readonly size: number;
    /** The relevant rigs and the played curves that determine all knots and jumps. */
    readonly paths: readonly {
      readonly rig: IAutoMovieResolvedRig;
      readonly curves: IBodyCurves;
    }[];
  }

  /** One complete search for all breaches of two units in the same staging. */
  export interface IPairProof {
    /** Solid numbers of the first and second link in their respective rigs. */
    readonly a: readonly number[];
    readonly b: readonly number[];
    readonly type: "clear" | "solid" | "inside";
    readonly isFirstInside: boolean;
    /** Metres. */
    readonly slack: number;
    /** Seconds. The search budget follows from this resolution and the domain. */
    readonly resolution: number;
    /** Seconds searched, including the clear space between breach brackets. */
    readonly domain: IAutoMovieMotionInterval;
    /** Requires the original collection's search entry to account for its siblings. */
    readonly budgeted?: true;
    /** Rigs that assigned the solid numbers, also for independent box bounds. */
    readonly rigs?: readonly [IAutoMovieResolvedRig, IAutoMovieResolvedRig];
    /** Missing placement of each unit, in the original direction. An exhausted search has neither. */
    readonly absent?: readonly [string | null, string | null];
    /** Number of readings required to account for this search. */
    readonly count: number;
    /** Position before neighbouring readings were joined for the report. */
    readonly index: number;
    /** Observations at the two ends of a breach bracket, needed to rejoin it. */
    readonly startsBelow?: boolean;
    readonly endsBelow?: boolean;
  }

  /** What follows from a distance that is too small. */
  export interface IDuty {
    /**
     * Whether another way is looked for. What is known to touch, to be stopped or to be
     * passed through is never led around.
     */
    readonly away: boolean;

    /** Which side leaves its way, as the author states it, or `null` when nobody does. */
    readonly yields: "a" | "b" | "both" | null;
  }

  /** What is asked at one second. */
  export interface IAt {
    /** The second. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;

    /** Pairs that count however far they are, with the gap that was asked for last. */
    readonly named: readonly INamed[];

    /** Bodies whose alternative poses must be checked before distance can exclude a global pair. */
    readonly alternate?: ReadonlySet<number>;
  }

  /** A pair that was found too near before. */
  export interface INamed extends Pick<IAutoMovieResolvedClearance, "a" | "b"> {
    /** Metres. The gap of the table counts where it is larger. */
    readonly gap: number;
  }

  /** Pairs with known places and the findings for this side of the movement. */
  export interface IReading extends AutoMovieKinematicsStatementMeasuring.ISolids {
    readonly findings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
  }

  /** Tells which pairs count in one movement. */
  export interface IReader {
    /**
     * List the pairs that a pose at one second has to hear.
     *
     * Beside the named pairs and global pairs involving an alternate pose, these are all whose links
     * are no farther from each other than they are large, by the balls around them. A pose that goes farther
     * than that is found by `measure` behind it, and the pair is then named.
     *
     * A pair of links counts once. Where solids of one link keep unlike gaps, the least one counts
     * for the link, so that nothing is held off that may come near. `measure` tells them apart.
     */
    readonly at: (props: IAt) => IReading;

    /**
     * List the pairs of links with their gaps over a time, cut where these change.
     */
    readonly during: (interval: IAutoMovieMotionInterval) => readonly IStage[];

    /**
     * List curve and law changes, reversals, span midpoints and drawn frames for a way search.
     */
    readonly seconds: (interval: IAutoMovieMotionInterval) => readonly number[];
  }

  /** The pairs that count until a second. */
  export interface IStage {
    /** The second. */
    readonly until: number;

    /** The pairs, by the numbers of the links in `prepared`. */
    readonly pairs: readonly IStagePair[];
  }

  /** Two links with what they have to keep. */
  export interface IStagePair extends IDuty {
    /** The links and the gap. */
    readonly pair: AutoMoviePhysicsClearanceProof.IPair;

    /** Number of the statement that decided it, or -1. */
    readonly statement: number;
  }

  /**
   * Prepare the solids of all bodies, and read what their rigs state of them.
   *
   * It reads no movement and no second, so one answer serves a whole staging. What is wrong
   * with a solid is told here once, and its pairs are untested.
   *
   * @param props.rigs The rig of each body, in the order of the staging.
   */
  export function prepare(
    props: { readonly rigs: readonly IAutoMovieResolvedRig[] },
  ): IAutoMovieStagingResult<IPrepared, IPrepared> {
    return prepareSolids(props.rigs);
  }

  /**
   * Put the answers of {@link prepare} for single rigs behind each other, as if they had been
   * asked together.
   *
   * No solid is prepared again. Whoever keeps the answer of each rig joins it for every staging
   * in which the rig stands. A finding names its link by the number among all links.
   *
   * @param props.parts The answer for the rig of each body, in the order of the staging.
   * @param props.bodies The solids of these answers, joined by
   *   `AutoMoviePhysicsClearancePreparing.join`.
   */
  export function join(props: {
    readonly parts: readonly IAutoMovieStagingResult<IPrepared, IPrepared>[];
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
  }): IAutoMovieStagingResult<IPrepared, IPrepared> {
    return joinSolids(props.parts, props.bodies);
  }

  /**
   * Read what every pair keeps over the time of the bodies that are looked at.
   *
   * What a pair has to keep changes with the statements, so the time is cut there and each part
   * is proven for itself. Two links that no box around their ways brings near each other are
   * clear without a pose. The way of every other pair is seen from the last link that carries
   * both, so what moves them together costs nothing. A pair for which nobody states a distance
   * has no entry.
   *
   * A pair that keeps its gap has one entry for its whole time, with a distance that it never
   * falls below. One that does not has an entry for each time in which it is too near, whose
   * begin and end are known within the time of the staging's tolerance. A time that no proof
   * covers is `untested` and says why.
   *
   * @param work Optional observer of this measuring alone, charged before each lookup, bound and placement. It
   *   is not kept and changes no answer. One that throws leaves no answer.
   */
  export function measure(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<IMeasurements, IMeasurements> {
    return measureClearances(props, work);
  }

  /**
   * Prepare only the laws and observation schedule used in a way search.
   */
  export function read(
    props: IMovement,
    need: "stages",
  ): Pick<IReader, "during" | "seconds">;
  /**
   * Prepare to tell which pairs count in a movement, at any second and over any time.
   *
   * The table of gaps is made once here, so whoever asks for many seconds of one movement keeps
   * the reader.
   */
  export function read(props: IMovement): IReader;
  export function read(
    props: IMovement,
    need?: "stages",
  ): IReader | Pick<IReader, "during" | "seconds"> {
    return prepareReader(props, need);
  }
}
