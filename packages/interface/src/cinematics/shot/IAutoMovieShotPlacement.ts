import type { IAutoMovieShotAim } from "./IAutoMovieShotAim";
import type { IAutoMovieShotFixed } from "./IAutoMovieShotFixed";
import type { IAutoMovieShotGroup } from "./IAutoMovieShotGroup";
import type { IAutoMovieShotMove } from "./IAutoMovieShotMove";
import type { IAutoMovieShotPair } from "./IAutoMovieShotPair";
import type { IAutoMovieShotPath } from "./IAutoMovieShotPath";
import type { IAutoMovieShotSingle } from "./IAutoMovieShotSingle";

/** One requested camera law. Unsupported fits return a framing finding. */
export type IAutoMovieShotPlacement =
  | IAutoMovieShotFixed
  | IAutoMovieShotPath
  | IAutoMovieShotAim
  | IAutoMovieShotSingle
  | IAutoMovieShotPair
  | IAutoMovieShotGroup
  | IAutoMovieShotMove;
