import type { IAutoMovieShotDistance } from "./IAutoMovieShotDistance";
import type { IAutoMovieShotFocusKeys } from "./IAutoMovieShotFocusKeys";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";

/** Positive axial depth at the actual pose. Blender camera.cc:303–327. */
export type IAutoMovieShotFocus =
  | IAutoMovieShotDistance
  | IAutoMovieShotTarget
  | IAutoMovieShotFocusKeys;
