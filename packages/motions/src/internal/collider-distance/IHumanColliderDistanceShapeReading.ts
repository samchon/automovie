import type { IHumanColliderDistanceDistanceReader } from "./IHumanColliderDistanceDistanceReader";
import type { IHumanColliderDistanceWorldBall } from "./IHumanColliderDistanceWorldBall";

/**
 * Fixed world screening and exact local-frame distance for one shape.
 */
export interface IHumanColliderDistanceShapeReading {
  /**
   * Conservative world sphere for the shape.
   */
  bound: IHumanColliderDistanceWorldBall;

  /**
   * Signed distance to each current world segment.
   */
  distance: IHumanColliderDistanceDistanceReader;
}
