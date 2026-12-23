import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";
import type { IAutoMovieStagingOpponent } from "./IAutoMovieStagingOpponent";

/** Proven to have no solution within the limits of the rigs. */
export interface IAutoMovieStagingOutcomeImpossible {
  /** The variant. */
  readonly type: "impossible";

  /** What is missing at least. */
  readonly remains: IAutoMovieQuantity;

  /** The limit that forbids it, with the statement or the coordinate it is of. */
  readonly against: readonly IAutoMovieStagingOpponent[];

  /** Why nothing else can exist, in one sentence. */
  readonly reason: string;
}
