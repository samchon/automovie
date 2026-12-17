import { AutoMovieCorePhysics } from "@automovie/core";

import type { IMaterialPairShape } from "./IMaterialPairShape";
import type { IMaterialPairShapeOf } from "./IMaterialPairShapeOf";

/**
 * A shape's support and nearest-point readers.
 */
export function prepareMaterialPairShape(
  shape: IMaterialPairShapeOf,
): IMaterialPairShape {
  return {
    support: AutoMovieCorePhysics.preparePhysicalShapeSupport(shape),
    nearest: AutoMovieCorePhysics.preparePhysicalShapeNearest(shape),
  };
}
