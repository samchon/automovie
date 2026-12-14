import type { ITaggedPhysicalLocalPointReference } from "./ITaggedPhysicalLocalPointReference";
import type { ITaggedPhysicalShapePointReference } from "./ITaggedPhysicalShapePointReference";

/** A point-bound reference after resolving the declared mode. */
export type ITaggedPhysicalPointReference =
  | ITaggedPhysicalLocalPointReference
  | ITaggedPhysicalShapePointReference;
