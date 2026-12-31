import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingPredicate } from "../condition/IAutoMovieStagingPredicate";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * One group of statements out of several.
 *
 * Only groups whose condition is true at the moment of choice can be taken.
 * Without a seed, groups are evaluated in declaration order and the first
 * group whose condition is true (or absent) is taken even if a later group's
 * condition is undecided; if an earlier group's condition is undecided before
 * any true group is reached, the choice is undecided. With a seed, every
 * group's condition must be decided before one eligible group is drawn by
 * weight, and the draw depends on the seed, the id and the pass alone. Choices
 * are made in the order of time, so a later one sees what an earlier one took.
 *
 * Conditions are read just before the moment, so a speed is the one before an
 * impact that happens at it. What has made the moment, such as a touch, counts as
 * true. What a group causes begins at the moment and changes nothing before it.
 *
 * When no group can be taken, or the choice is undecided under the rules
 * above, the choice is reported and nothing happens.
 */
export interface IAutoMovieStagingChoice extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "choice";

  /** The moment of choice. */
  readonly at: IAutoMovieInstantReference;

  /**
   * Seed of the draw. Absent, the order of the groups decides.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly seed?: number;

  /**
   * The groups.
   *
   * @minItems 1
   */
  readonly groups: readonly IAutoMovieStagingChoice.IGroup[];
}
export namespace IAutoMovieStagingChoice {
  /** One group. */
  export interface IGroup {
    /** Id among the groups. */
    readonly id: string;

    /** When it can be taken. Absent, always. */
    readonly when?: IAutoMovieStagingPredicate;

    /**
     * Its weight in a draw. Absent, 1.
     *
     * @exclusiveMinimum 0
     */
    readonly weight?: number;

    /** What then holds. An empty list does nothing. */
    readonly statements: readonly IAutoMovieStagingStatement[];
  }
}
