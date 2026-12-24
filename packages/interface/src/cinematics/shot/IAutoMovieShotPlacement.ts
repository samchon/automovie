import type { IAutoMovieShotKeys } from "./IAutoMovieShotKeys";
import type { IAutoMovieShotMove } from "./IAutoMovieShotMove";
import type { IAutoMovieShotStation } from "./IAutoMovieShotStation";

/** One requested camera law. Unsupported fits return a framing finding. */
export type IAutoMovieShotPlacement =
  | IAutoMovieShotStation
  | IAutoMovieShotMove
  | IAutoMovieShotKeys;
