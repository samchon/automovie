import { AutoMovieEnginePhysics } from "@automovie/engine";

import type { IMaterialPairShape } from "./IMaterialPairShape";
import type { IMaterialPairShapeOf } from "./IMaterialPairShapeOf";

/**
 * A shape's support and nearest-point readers.
 */
export function prepareMaterialPairShape(shape: IMaterialPairShapeOf): IMaterialPairShape {
  return {
    support: AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape),
    nearest: AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape),
  };
}
