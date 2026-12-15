import type { IAutoMovieShotSpatialSelectorFormation } from "../formation/IAutoMovieShotSpatialSelectorFormation";
import type { IAutoMovieShotSpatialSelectorLandmark } from "./IAutoMovieShotSpatialSelectorLandmark";
import type { IAutoMovieShotSpatialSelectorNode } from "./IAutoMovieShotSpatialSelectorNode";
import type { IAutoMovieShotSpatialSelectorPoint } from "./IAutoMovieShotSpatialSelectorPoint";

/**
 * A world-space spatial operand resolved from one current compiled shot or its
 * production world.
 */
export type IAutoMovieShotSpatialSelector =
  | IAutoMovieShotSpatialSelectorNode
  | IAutoMovieShotSpatialSelectorFormation
  | IAutoMovieShotSpatialSelectorLandmark
  | IAutoMovieShotSpatialSelectorPoint;
