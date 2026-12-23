import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAssumed,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

/** Write what was asked and what the finished motion shows of it. */
export namespace AutoMovieKinematicsStagingReporting {
  /** What is asked. */
  export interface IProps extends Pick<AutoMovieKinematicsMotionMeasuring.IProps, "staging" | "schedule" | "motion"> {
    /** The movements of the common masses. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /**
     * The motion before its corrections, or `null` for a staging without a base and
     * without a way.
     */
    readonly laid: IAutoMovieStagedMotion | null;

    /** What the solves found to stand against a statement. */
    readonly held: readonly IAutoMovieStagingHeld[];

    /** Work that stopped at its number of rounds. */
    readonly rounds: readonly IAutoMovieStagingReportRound[];

    /** What could not be tested, for example because a rig lacks a number. */
    readonly untested: readonly AutoMovieKinematicsBaseChecking.IUntested[];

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
   * Every answer is measured again. No solve reports its own success, so what a
   * later correction has broken is seen. A solve only adds why something was not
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
   * It refuses a motion that belongs to another staging. The cost is that of
   * measuring every statement and every limit once.
   */
  export function report(props: IProps): IAutoMovieStagingResult<IAutoMovieStagingReport> {
    // @todo Judge every statement and limit on the motion, add the reasons of the
    // solves and measure the difference to the motion before. It is the only place
    // from which an author learns whether a wish was met.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsStagingReporting.report", props);
  }
}
