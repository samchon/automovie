import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/** One single moment. */
export interface IAutoMovieStagingMoment {
  /** The variant. */
  readonly type: "moment";

  /** The moment. */
  readonly at: IAutoMovieInstantReference;
}
