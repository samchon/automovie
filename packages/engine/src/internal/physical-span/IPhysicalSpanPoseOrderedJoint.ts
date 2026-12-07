import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { preparePhysicalSwingReferenceCompute } from "./preparePhysicalSwingReferenceCompute";

/**
 * A joint with the ordered place of the joint carrying its parent.
 *
 * -1 where none does.
 */
export interface IPhysicalSpanPoseOrderedJoint {
  joint: IAutoMoviePhysicalJoint;
  parent: number;
  compose: ReturnType<typeof preparePhysicalSwingReferenceCompute>;
}
