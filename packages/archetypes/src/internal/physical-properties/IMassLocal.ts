import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IPrimitiveMassArchetype } from "./IPrimitiveMassArchetype";

/**
 * A supported local solid, primitive or convex cell, with an optional
 * non-axis-aligned principal frame.
 */
export type IMassLocal = IPrimitiveMassArchetype & {
  /**
   * Principal-to-part unit rotation, absent for the existing axial primitives.
   */
  inertiaRotation?: IAutoMovieQuaternion;
};
