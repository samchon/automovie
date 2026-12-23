import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** What times or poses have decided about a choice or a cycle. */
export type IAutoMovieResolvedDecision =
  | IAutoMovieResolvedDecision.ITaken
  | IAutoMovieResolvedDecision.IRun;
export namespace IAutoMovieResolvedDecision {
  /**
   * The moment of a choice has come. Which of the groups is taken is decided where
   * the staging is read, so the rule and the draw stand in one place.
   */
  export interface ITaken {
    /** The variant. */
    readonly type: "taken";

    /** The choice. */
    readonly address: IAutoMovieStagingAddress;

    /**
     * Numbers of all groups that can be taken, in the order of the choice. Empty
     * when none can, or when a condition is undecided.
     */
    readonly groups: readonly number[];
  }

  /** A cycle ran for a number of passes. */
  export interface IRun {
    /** The variant. */
    readonly type: "run";

    /** The cycle. */
    readonly address: IAutoMovieStagingAddress;

    /** Passes. */
    readonly passes: number;
  }
}
