import type {
  IAutoMovieResolvedMass,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedViolation,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAssumed,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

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

    /** The movements of the common masses. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /**
     * The motion before its corrections, or `null` for a staging without a base and
     * without a way.
     */
    readonly laid: IAutoMovieStagedMotion | null;

    /**
     * What each addition and each draw brought by itself, as it was laid: on coordinates in
     * `parts`, on frames in `frames`. What the played motion lacks of it is told as taken.
     * Absent, no share is known.
     */
    readonly added?: Pick<AutoMovieKinematicsMotionAddition.IAdded, "parts" | "frames">;

    /**
     * Where the additions on frames led these frames from the settled movement. What the
     * played frame lacks of it was taken from the additions, and a correction below them is
     * no part of it. Absent, no such place is known.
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

    /**
     * What was decided for the author while times, ways and poses were found. They are
     * decisions and no successes, so they are taken over as they come. `costs`,
     * `rest`, `pose`, `place` and `bearing` follow from the staging and the motion, so they
     * are found here and are not handed over.
     */
    readonly assumed: readonly IAssumed[];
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
   * time never came has it too, with that reason. How far the motion left its base or
   * the way that was laid is measured between the two motions, after all corrections of
   * one coordinate have been summed.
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
   */
  export function report(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieStagingReport> {
    return reportStaging(props);
  }
}
