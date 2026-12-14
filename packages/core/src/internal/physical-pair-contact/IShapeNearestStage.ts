import { SHAPE_NEAREST_AT } from "./SHAPE_NEAREST_AT";
import type { ShapeNearestAt } from "./ShapeNearestAt";

export interface IShapeNearestStage {
  readonly [SHAPE_NEAREST_AT]?: ShapeNearestAt;
}
