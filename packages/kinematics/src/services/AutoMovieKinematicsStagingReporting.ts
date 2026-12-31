import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedViolation,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAssumed,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type * as iCorrectionFacts from "../internal/staging-reporting/ICorrectionFacts";
import { reportStaging } from "../internal/staging-reporting/reportStaging";
import type { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMotionAddition } from "./AutoMovieKinematicsMotionAddition";
import type { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

/** Write what was asked and what the finished motion shows of it. */
export namespace AutoMovieKinematicsStagingReporting {
  /** What is asked. */
  export interface IProps extends Pick<
    AutoMovieKinematicsMotionMeasuring.IProps,
    "staging" | "schedule" | "motion"
  > {
    /**
     * Frames that belong to another movement than this one. A frame with the rule `base` is
     * found here by what it says. One that is missing leaves what reads it untested. Absent,
     * no such frame is known.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];

    /** Events proved false throughout the given time on this very staging and schedule. */
    readonly missedEvents?: readonly {
      readonly statement: number;
      readonly interval: IAutoMovieMotionInterval;
    }[];

    /** The movements of the common masses. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /**
     * The motion before its corrections, or `null` where nobody made it. What the staging asks for
     * in `report` needs it, and so does a path that states the rate of a coordinate.
     */
    readonly laid: IAutoMovieStagedMotion | null;

    /**
     * What each addition and each draw brought by itself, as it was laid: on coordinates in
     * `parts`, on frames in `frames`. What the played motion lacks of it is told as taken.
     * Absent, no share is known.
     */
    readonly added?: Pick<AutoMovieKinematicsMotionAddition.IAdded, "parts" | "frames">;

    /**
     * Coordinates of `laid` that stopped at the end of their range, each with the curve that was
     * asked of it. What the stop took from an addition is measured from there. Absent, `laid`
     * shows all that was asked.
     */
    readonly unstopped?: readonly IUnstopped[];

    /**
     * Where the declared ways lead their frames, and where the additions on frames led these from
     * the settled movement. How far a frame left its way is measured from there. What the played
     * frame lacks of an addition was taken from it, and a correction below it is no part of that. A
     * way that is missing here leaves its statement untested. Absent, no such place is known.
     */
    readonly wanted?: readonly AutoMovieKinematicsBaseChecking.IWanted[];

    /** What the solves found to stand against a statement. */
    readonly held: readonly IAutoMovieStagingHeld[];

    /** Work that stopped at its number of rounds. */
    readonly rounds: readonly IAutoMovieStagingReportRound[];

    /**
     * What the last check read of the distances in the very movement that `motion` is written
     * from. A pair that it has read is not read again. Absent, all pairs are read here.
     */
    readonly measured?: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];

    /** Raw joint extrema of the last check, reused only on matching cubics. */
    readonly ranges?: AutoMovieKinematicsBaseChecking.IChecked["ranges"];

    /** What could not be tested, for example because a rig lacks a number. */
    readonly untested: readonly AutoMovieKinematicsBaseChecking.IUntested[];

    /**
     * What the last check of the motion found missed. A limit that is read here has its own
     * answer, so only the others are told from there, such as bodies that their contacts do
     * not bear. Absent, no such miss is known.
     */
    readonly violations?: readonly IAutoMovieResolvedViolation[];

    /** Optional precomputed statement reads for `staging`, avoiding redundant `StatementReads.find`. */
    readonly reads?: IAutoMovieResolvedReads;

    /** Raw per-cell correction excursion facts from a prior report for exact cell reuse. */
    readonly previousCorrections?: ICorrectionFacts;

    /** Receives raw per-cell correction excursion facts computed by this report for reuse on a later edit. */
    readonly onCorrections?: (facts: ICorrectionFacts) => void;

    /**
     * What was decided for the author while times, ways and poses were found. They are
     * decisions and no successes, so they are taken over as they come. `costs`,
     * `rest`, `pose`, `place` and `bearing` follow from the staging and the motion, so they
     * are found here and are not handed over.
     */
    readonly assumed: readonly IAssumed[];
  }

  /** Raw correction excursion facts carried across incremental reports. */
  export type ICorrectionFacts = iCorrectionFacts.ICorrectionFacts;

  /** What was asked of one coordinate before it stopped at the end of its range. */
  export interface IUnstopped {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate in its rig. */
    readonly coordinate: number;

    /** The curve that was asked. */
    readonly curve: IAutoMovieStagedCurve;
  }

  /** One decision for one statement. */
  export interface IAssumed {
    /** Number of the statement. */
    readonly statement: number;

    /** What was assumed. */
    readonly what: IAutoMovieStagingAssumed;
  }

  /**
   * Make the report from the motion that is played.
   *
   * Every answer is measured on the motion itself, or taken from the last check of it. No
   * solve reports its own success, so what a later correction has broken is seen. A solve only adds why something was not
   * reached and whether that is proven.
   *
   * Each occurrence of a statement has an entry, in the author's order. One whose
   * time never came has it too, with that reason. How far a frame left its declared way is measured
   * from the way itself. How far the motion left its base or the stated rate of a coordinate is
   * measured between the two motions, after all corrections of one coordinate have been summed.
   *
   * The place in the source of each statement is the one that the staging states.
   * `AutoMovieKinematicsReportLocating` puts in another one when lines have moved
   * and nothing else.
   *
   * What costs more than the check of the motion and what no picture needs is worked out only
   * where the staging asks for it in `report`.
   *
   * It refuses a motion that belongs to another staging. The cost is that of
   * measuring every statement and every limit once.
   *
   * @param work Optional observer of this report alone, charged before each row and reading.
   *   It is not kept and changes no answer. One that throws leaves no report.
   */
  export function report(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<IAutoMovieStagingReport> {
    return reportStaging(props, work);
  }
}
