import type { IAutoMovieStagingOpponentLimit } from "./IAutoMovieStagingOpponentLimit";
import type { IAutoMovieStagingOpponentStatement } from "./IAutoMovieStagingOpponentStatement";

/** What stands against a wish. */
export type IAutoMovieStagingOpponent =
  | IAutoMovieStagingOpponentStatement
  | IAutoMovieStagingOpponentLimit;
