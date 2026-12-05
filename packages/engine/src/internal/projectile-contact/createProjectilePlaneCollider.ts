import type { IAutoMovieVector3, IAutoMovieProjectileFirstContact } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareProjectilePlaneDeparture } from "./prepareProjectilePlaneDeparture";
import { readProjectileColliderDeparture } from "./readProjectileColliderDeparture";

/**
 * A fixed plane, solid on the side its normal points away from: the ground.
 *
 * @param id The collider's id.
 * @param point A point of the plane, world metres.
 * @param normal Its outward normal, non-zero.
 * @returns The collider.
 */
export function createProjectilePlaneCollider(
  id: string,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieProjectileFirstContact.ICollider {
  /**
   * A fixed plane, solid on the side its normal points away from: the ground.
   * Parameter id: The collider's id.
   * Parameter point: A point of the plane, world metres.
   * Parameter normal: Its outward normal, non-zero.
   * Returns: The collider.
   */
  const n: IAutoMovieVector3 = Object.freeze(
    AutoMovieEngineVector3.normalize(normal),
  );
  const fixedPoint: IAutoMovieVector3 = Object.freeze({ ...point });
  /**
   * The signed plane height of one endpoint.
   */
  function height(endpoint: IAutoMovieVector3): number {
    return (
      (endpoint.x - fixedPoint.x) * n.x +
      (endpoint.y - fixedPoint.y) * n.y +
      (endpoint.z - fixedPoint.z) * n.z
    );
  }
  return {
    id,
    plane: { point: fixedPoint, normal: n },
    speed: (): number => 0,
    distance: (a, b): number =>
      a === b ? height(a) : Math.min(height(a), height(b)),
    departure: readProjectileColliderDeparture((projectile, options) =>
      prepareProjectilePlaneDeparture(id, n, projectile, options),
    ),
    nearest: (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMovieProjectileFirstContact.INearest => {
      const da: number = height(a);
      const db: number = a === b ? da : height(b);
      const low: IAutoMovieVector3 = da <= db ? a : b;
      const d: number = Math.min(da, db);
      return {
        distance: d,
        point: AutoMovieEngineVector3.subtract(
          low,
          AutoMovieEngineVector3.scale(n, d),
        ),
        normal: n,
      };
    },
  };

}
