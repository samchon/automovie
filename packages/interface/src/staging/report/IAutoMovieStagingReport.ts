import type { AutoMovieStagingReportPart } from "./AutoMovieStagingReportPart";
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

  /**
   * The parts that the staging asked for. What another part would tell was not asked, and
   * its absence says nothing about the motion.
   */
  readonly asked: readonly AutoMovieStagingReportPart[];

  /** One entry for each occurrence of a statement, in the author's order. */
  readonly statements: readonly IAutoMovieStagingReportStatement[];

  /**
   * Where the played motion left a base or the way that was laid for a wish, by how much
   * and for what, in order of body, coordinate and time. A staging with neither has none.
   * `null` when it was not asked.
   */
  readonly corrections: readonly IAutoMovieStagingReportCorrection[] | null;

  /**
   * Limits of the rigs, read again from the finished motion. Only limits that
   * are exceeded or that could not be tested are listed. The strength of a coordinate is
   * read when `effort` was asked. One that states no strength stands there as untested with the
   * greatest force or moment that it had to give.
   */
  readonly limits: readonly IAutoMovieStagingReportLimit[];

  /**
   * Pairs of bodies that came too near to each other, that a statement speaks of or that were
   * not tested. With `near` also those that only came near.
   */
  readonly pairs: readonly IAutoMovieStagingReportPair[];

  /**
   * Ease of every body whose rig states a comfort, in the order of the bodies. `null` when
   * it was not asked.
   */
  readonly comfort: readonly IAutoMovieStagingReportComfort[] | null;

  /** Rounds that were used up before the result settled. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}
