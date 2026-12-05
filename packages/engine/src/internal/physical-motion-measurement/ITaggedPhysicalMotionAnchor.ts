import type { ITaggedPhysicalLocalAnchor } from "./ITaggedPhysicalLocalAnchor";
import type { ITaggedPhysicalRayAnchor } from "./ITaggedPhysicalRayAnchor";
import type { ITaggedPhysicalBlendAnchor } from "./ITaggedPhysicalBlendAnchor";

/** The declared motion witness with a stable discriminant. */
export type ITaggedPhysicalMotionAnchor =
  | ITaggedPhysicalLocalAnchor
  | ITaggedPhysicalRayAnchor
  | ITaggedPhysicalBlendAnchor;
