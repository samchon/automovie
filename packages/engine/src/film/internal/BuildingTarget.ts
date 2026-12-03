import {
  IAutoMoviePropRelationTarget,
  type IAutoMoviePropRelationTargetPropAffordance,
} from "@automovie/interface";

export type BuildingTarget = Exclude<
  IAutoMoviePropRelationTarget,
  IAutoMoviePropRelationTargetPropAffordance
>;
