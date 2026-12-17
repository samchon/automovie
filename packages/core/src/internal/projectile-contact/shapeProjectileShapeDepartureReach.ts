import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { oneProjectileShapeDepartureNorm } from "./oneProjectileShapeDepartureNorm";
import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

/**
 * Upper Euclidean reach of the whole shape about its parent origin.
 */
export function shapeProjectileShapeDepartureReach(
  shape: IAutoMoviePhysicalShape,
): number {
  const offset: number = oneProjectileShapeDepartureNorm(
    shape.transform.position,
  );
  switch (shape.kind) {
    case "sphere":
      return upperProjectileShapeDeparture(offset + shape.radius);
    case "capsule":
      return upperProjectileShapeDeparture(
        offset + upperProjectileShapeDeparture(shape.halfLength + shape.radius),
      );
    case "box":
      return upperProjectileShapeDeparture(
        offset + oneProjectileShapeDepartureNorm(shape.halfExtents),
      );
    case "hull": {
      let radius: number = 0;
      for (const point of shape.points)
        radius = Math.max(radius, oneProjectileShapeDepartureNorm(point));
      return upperProjectileShapeDeparture(offset + radius);
    }
  }
}
