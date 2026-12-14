import type { ITaggedPhysicalBlendAnchor } from "./ITaggedPhysicalBlendAnchor";
import type { ITaggedPhysicalLocalAnchor } from "./ITaggedPhysicalLocalAnchor";
import type { ITaggedPhysicalRayAnchor } from "./ITaggedPhysicalRayAnchor";

/** The declared motion witness with a stable discriminant. */
export type ITaggedPhysicalMotionAnchor =
  | ITaggedPhysicalLocalAnchor
  | ITaggedPhysicalRayAnchor
  | ITaggedPhysicalBlendAnchor;
