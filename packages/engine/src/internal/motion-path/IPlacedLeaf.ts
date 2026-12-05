import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";

import type { ILeafSample } from "./ILeafSample";

/**
 * One leaf with its sample reader.
 */
export interface IPlacedLeaf {
  leaf: IBakeMotionPathPathLeaf;
  sample: ILeafSample;
}
