import type { IObstacleNormal as ISteerAutoMovieCrowdGeometryObstacleNormal } from "./IObstacleNormal";

/**
 * One corner of a footprint and how it moves as the footprint grows.
 */
export interface IObstacleMitre {
  x: number;
  z: number;
  nx: number;
  nz: number;
  divisor: number;

  /**
   * The outward unit normal of the edge that leaves the corner.
   */
  own: ISteerAutoMovieCrowdGeometryObstacleNormal;
}
