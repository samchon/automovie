import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/** A part of what all relations of a body carry together. */
export interface IAutoMovieStagingLoadShare {
  /** The variant. */
  readonly type: "share";

  /**
   * From 0 to 1. The stated shares of one body sum to 1, or to less when other
   * relations state none.
   */
  readonly share: IAutoMovieStagingScalar;
}
