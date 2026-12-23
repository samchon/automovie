import type { IAutoMovieShotAim } from "./IAutoMovieShotAim";
import type { IAutoMovieShotFixed } from "./IAutoMovieShotFixed";
import type { IAutoMovieShotGroup } from "./IAutoMovieShotGroup";
import type { IAutoMovieShotPair } from "./IAutoMovieShotPair";
import type { IAutoMovieShotPath } from "./IAutoMovieShotPath";
import type { IAutoMovieShotSingle } from "./IAutoMovieShotSingle";

/** One camera law that needs no other to blend with. */
export type IAutoMovieShotStation =
  | IAutoMovieShotFixed
  | IAutoMovieShotPath
  | IAutoMovieShotAim
  | IAutoMovieShotSingle
  | IAutoMovieShotPair
  | IAutoMovieShotGroup;
