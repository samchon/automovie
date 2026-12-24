import type { IAutoMovieShotPoint } from "./IAutoMovieShotPoint";
import type { IAutoMovieShotTargetFrame } from "./IAutoMovieShotTargetFrame";
import type { IAutoMovieShotTargetPath } from "./IAutoMovieShotTargetPath";

/** Resolve a world point independently of where the camera stands. */
export type IAutoMovieShotTarget =
  | IAutoMovieShotPoint
  | IAutoMovieShotTargetFrame
  | IAutoMovieShotTargetPath;
