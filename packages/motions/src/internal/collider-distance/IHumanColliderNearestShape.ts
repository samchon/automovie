import { AutoMovieCorePhysics } from "@automovie/core";

import { prepareHumanColliderDistanceShape } from "./prepareHumanColliderDistanceShape";

export type IHumanColliderNearestShape = ReturnType<typeof prepareHumanColliderDistanceShape> & {
  nearest: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeNearest>;
};
