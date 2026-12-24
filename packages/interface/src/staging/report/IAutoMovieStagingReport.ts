import type { IAutoMovieStagingReportComfort } from "./IAutoMovieStagingReportComfort";
import type { IAutoMovieStagingReportCorrection } from "./IAutoMovieStagingReportCorrection";
import type { IAutoMovieStagingReportLimit } from "./IAutoMovieStagingReportLimit";
import type { IAutoMovieStagingReportPair } from "./IAutoMovieStagingReportPair";
import type { IAutoMovieStagingReportRound } from "./IAutoMovieStagingReportRound";
import type { IAutoMovieStagingReportStatement } from "./IAutoMovieStagingReportStatement";

/**
 * What a staging asked and what was reached.
 *
 * It is made from the finished motion, after everything that writes to it, so
 * it speaks of what is played and of nothing else.
 *
 * This form is open to change until the plans that are built on it have been
 * compared. A reader states what it needs and does not build on a detail.
 */
export interface IAutoMovieStagingReport {
  /** The tag. */
  readonly type: "staging-report";

  /** Id of the staging. */
  readonly staging: string;

  /** Digest of the motion it speaks of. */
  readonly motion: string;

  /** One entry for each occurrence of a statement, in the author's order. */
  readonly statements: readonly IAutoMovieStagingReportStatement[];

  /**
   * Where the played motion left a base or the way that was laid for a wish, by how much
   * and for what, in order of body, coordinate and time. A staging with neither has none.
   */
  readonly corrections: readonly IAutoMovieStagingReportCorrection[];

  /**
   * Limits of the rigs, read again from the finished motion. Only limits that
   * are exceeded or that could not be tested are listed.
   */
  readonly limits: readonly IAutoMovieStagingReportLimit[];

  /** Pairs of bodies that came near each other or were not tested. */
  readonly pairs: readonly IAutoMovieStagingReportPair[];

  /** Ease of every body whose rig states a comfort, in the order of the bodies. */
  readonly comfort: readonly IAutoMovieStagingReportComfort[];

  /** Rounds that were used up before the result settled. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}
