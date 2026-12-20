import type { IAutoMovieShotJoint } from "./IAutoMovieShotJoint";
import type { IAutoMovieShotPoint } from "./IAutoMovieShotPoint";
import type { IAutoMovieShotTargetDisplaySite } from "./IAutoMovieShotTargetDisplaySite";
import type { IAutoMovieShotTargetPart } from "./IAutoMovieShotTargetPart";
import type { IAutoMovieShotTargetPath } from "./IAutoMovieShotTargetPath";
import type { IAutoMovieShotTargetSite } from "./IAutoMovieShotTargetSite";

/** Resolve a world point independently of where the camera stands. */
export type IAutoMovieShotTarget =
  | IAutoMovieShotJoint
  | IAutoMovieShotPoint
  | IAutoMovieShotTargetDisplaySite
  | IAutoMovieShotTargetPart
  | IAutoMovieShotTargetPath
  | IAutoMovieShotTargetSite;
