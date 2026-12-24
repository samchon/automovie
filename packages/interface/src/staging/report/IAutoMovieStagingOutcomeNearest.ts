import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";
import type { IAutoMovieStagingOpponent } from "./IAutoMovieStagingOpponent";

/** Missed, with the best state that was found. */
export interface IAutoMovieStagingOutcomeNearest {
  /** The variant. */
  readonly type: "nearest";

  /** What is missing. */
  readonly remains: IAutoMovieQuantity;

  /** Stronger wishes and limits that held it back, strongest first. */
  readonly against: readonly IAutoMovieStagingOpponent[];
}
