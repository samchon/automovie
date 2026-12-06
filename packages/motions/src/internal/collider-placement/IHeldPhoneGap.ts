import { AutoMovieEnginePhysics } from "@automovie/engine";

/**
 * A shape's signed distance to another's, from the two parent poses.
 */
export type IHeldPhoneGap = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
>;
