import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** What times or poses have decided about a choice or a cycle. */
export type IAutoMovieResolvedDecision =
  | IAutoMovieResolvedDecision.ITaken
  | IAutoMovieResolvedDecision.IRun;
export namespace IAutoMovieResolvedDecision {
  /** One group of a choice was taken. */
  export interface ITaken {
    /** The variant. */
    readonly type: "taken";

    /** The choice. */
    readonly address: IAutoMovieStagingAddress;

    /** Number of the group in the order of the choice. */
    readonly group: number;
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
