import type {
  preparePhysicalShapeNearest,
} from "../physical-shape-reads/preparePhysicalShapeNearest";
import type { IShapeNearestStage } from "./IShapeNearestStage";

export type ShapeNearest = ReturnType<
  typeof preparePhysicalShapeNearest
> & IShapeNearestStage;
