import { AutoMovieCorePhysics } from "@automovie/core";

/**
 * A shape's signed distance to another's, from the two parent poses.
 */
export type IHeldPhoneGap = ReturnType<
  typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance
>;
