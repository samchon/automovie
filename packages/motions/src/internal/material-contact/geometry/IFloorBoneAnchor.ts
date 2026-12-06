import { AutoMovieEnginePhysics } from "@automovie/engine";

/** A shape's surface-anchor reader. */
export type IFloorBoneAnchor = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
>;
