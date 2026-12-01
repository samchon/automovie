import { IAutoMoviePropRelationTarget } from "@automovie/interface";
import type { IAutoMoviePropRelationTargetPropAffordance } from "@automovie/interface";

export type BuildingTarget = Exclude<
  IAutoMoviePropRelationTarget,
  IAutoMoviePropRelationTargetPropAffordance
>;
