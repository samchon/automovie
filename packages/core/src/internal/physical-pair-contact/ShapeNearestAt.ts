import type {
  preparePhysicalShapeNearestQuery,
} from "../physical-shape/query/preparePhysicalShapeNearestQuery";

export type ShapeNearestAt = ReturnType<
  typeof preparePhysicalShapeNearestQuery
>;
