import type { IAutoMovieStagingOutcomeImpossible } from "./IAutoMovieStagingOutcomeImpossible";
import type { IAutoMovieStagingOutcomeMet } from "./IAutoMovieStagingOutcomeMet";
import type { IAutoMovieStagingOutcomeNearest } from "./IAutoMovieStagingOutcomeNearest";
import type { IAutoMovieStagingOutcomeUndecided } from "./IAutoMovieStagingOutcomeUndecided";
import type { IAutoMovieStagingOutcomeUntested } from "./IAutoMovieStagingOutcomeUntested";

/**
 * How far something was reached.
 *
 * Only `met` is a success. `impossible` is proven. `nearest` is the best that
 * was found, without a proof that nothing better exists. `undecided` was tested
 * without a result, and `untested` was not tested at all. No other word stands
 * for the last two.
 */
export type IAutoMovieStagingOutcome =
  | IAutoMovieStagingOutcomeMet
  | IAutoMovieStagingOutcomeImpossible
  | IAutoMovieStagingOutcomeNearest
  | IAutoMovieStagingOutcomeUndecided
  | IAutoMovieStagingOutcomeUntested;
