import type { ILeafSample } from "./ILeafSample";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";

/**
 * One leaf with its sample reader.
 */
export interface IPlacedLeaf {
  leaf: IBakeMotionPathPathLeaf;
  sample: ILeafSample;
}
