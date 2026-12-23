import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedViolation,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Find where a movement does not meet what is asked, and what has to be solved. */
export namespace AutoMovieKinematicsBaseChecking {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The movement of every body with its additions, before any correction. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** The movements of the common masses that were found. */
    readonly masses: readonly IAutoMovieResolvedMass[];

    /**
     * What is known of the distances between the bodies, from their proof. A
     * part without an entry was not tested and is returned as untested.
     */
    readonly clearances: readonly IAutoMovieResolvedViolation[];
  }

  /** What was found. */
  export interface IChecked {
    /** Everything that is not met, in order of time and then of the statements. */
    readonly violations: readonly IAutoMovieResolvedViolation[];

    /** What has to be solved for it. An empty list plays the movement as it is. */
    readonly spans: readonly IAutoMovieResolvedSpan[];

    /** Statements and limits that could not be tested, with what is missing. */
    readonly untested: readonly IAutoMovieStagingAnswer[];
  }

  /**
   * Test a movement against its statements and limits, and plan the correction.
   *
   * It looks at relations, goals, ranges, couplings, limits of speed and the
   * balance. Between two seconds it bounds what can happen, so a violation that
   * begins and ends between two samples is found too. Where a bound cannot
   * decide, the time is counted as violated.
   *
   * A span holds the violations of one connected group, the statements that
   * their correction could disturb, and the fewest roots and coordinates that
   * can mend them: those that a violated statement reads and that the base lets
   * go. Its time is that of the violations with the growth and the fading that
   * the base or the limits of the rig ask for. Spans that touch and share an
   * unknown are one.
   *
   * It moves nothing. After a correction the same call on the corrected movement
   * tells whether anything is left, and a violation that the correction itself
   * has made is found like any other. The cost grows with the pieces of the
   * curves times the statements that read them.
   */
  export function check(props: IProps): IAutoMovieStagingResult<IChecked> {
    // @todo Bound every statement and limit over each piece of the curves, join
    // what is violated into connected spans and list the unknowns of each. It
    // keeps the work of the solves to the seconds and joints that need it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsBaseChecking.check", props);
  }
}
