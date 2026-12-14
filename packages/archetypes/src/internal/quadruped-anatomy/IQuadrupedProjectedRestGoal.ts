import type { AutoMovieCorePlanarSupport } from "@automovie/core";

import type { IQuadrupedRestGoal } from "./IQuadrupedRestGoal";

/** One closed support key and the distal headings that generated it. */
export interface IQuadrupedProjectedRestGoal extends IQuadrupedRestGoal {
  readonly directions: AutoMovieCorePlanarSupport.IPreferredDistal;
}
