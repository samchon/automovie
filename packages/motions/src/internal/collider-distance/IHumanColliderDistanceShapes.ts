import type { prepareHumanColliderDistanceShape } from "./prepareHumanColliderDistanceShape";

export type IHumanColliderDistanceShapes = readonly ReturnType<
  typeof prepareHumanColliderDistanceShape
>[];
