import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IMeshGapTriangle } from "./IMeshGapTriangle";

/** One surface prepared for gap measurement as a box hierarchy of triangles. */
export interface IMeshGapSurface {
  /** The hierarchy's root, enclosing every triangle. */
  root: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>;
}
