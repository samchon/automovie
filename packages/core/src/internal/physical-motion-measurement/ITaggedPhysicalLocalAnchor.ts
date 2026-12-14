import type { IAutoMovieMeasurePhysicalMotionConstraintLocalAnchor } from "@automovie/interface";

/** The local mode of a normalized motion witness. */
export interface ITaggedPhysicalLocalAnchor extends IAutoMovieMeasurePhysicalMotionConstraintLocalAnchor {
  type: "local";
}
