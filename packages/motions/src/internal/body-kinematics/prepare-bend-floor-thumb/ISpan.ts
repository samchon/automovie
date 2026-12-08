import type { AutoMovieEnginePhysics } from "@automovie/engine";

/**
 * A shape's span along an axis, from its parent pose.
 */
export type ISpan = ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>;
