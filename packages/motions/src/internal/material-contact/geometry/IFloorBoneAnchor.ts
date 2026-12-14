import { AutoMovieCorePhysics } from "@automovie/core";

/** A shape's surface-anchor reader. */
export type IFloorBoneAnchor = ReturnType<
  typeof AutoMovieCorePhysics.preparePhysicalShapeSurfaceAnchor
>;
