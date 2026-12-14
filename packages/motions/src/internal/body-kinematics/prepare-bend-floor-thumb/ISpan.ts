import type { AutoMovieCorePhysics } from "@automovie/core";

/**
 * A shape's span along an axis, from its parent pose.
 */
export type ISpan = ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSpan>;
