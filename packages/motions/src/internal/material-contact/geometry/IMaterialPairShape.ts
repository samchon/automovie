import { AutoMovieCorePhysics } from "@automovie/core";

/**
 * A shape's prepared readers.
 */
export interface IMaterialPairShape {
  support: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeSupport
  >;
  nearest: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeNearest
  >;
}
