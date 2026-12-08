import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./IPathLeaf";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./IPreparedCubic";

/**
 * A path's segments cut into leaves by arc length.
 */
export interface IPathBake {
  cubics: readonly IBakeMotionPathPreparedCubic[];
  length: number;
  leaves: readonly IBakeMotionPathPathLeaf[];
}
