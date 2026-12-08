import { AutoMovieEnginePhysics } from "@automovie/engine";

/**
 * A shape's prepared readers.
 */
export interface IMaterialPairShape {
  support: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport
  >;
  nearest: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
  >;
}
