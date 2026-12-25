import type { IAutoMovieShotDistance } from "./IAutoMovieShotDistance";
import type { IAutoMovieShotFocusKeys } from "./IAutoMovieShotFocusKeys";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";

/** Positive axial depth at the actual pose. */
export type IAutoMovieShotFocus =
  | IAutoMovieShotDistance
  | IAutoMovieShotTarget
  | IAutoMovieShotFocusKeys;
