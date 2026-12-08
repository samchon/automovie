import { AutoMovieEnginePhysics } from "@automovie/engine";

import { prepareHumanColliderDistanceShape } from "./prepareHumanColliderDistanceShape";

export type IHumanColliderNearestShape = ReturnType<typeof prepareHumanColliderDistanceShape> & {
  nearest: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest>;
};
