import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { ScenicContainerConstructionBuilder } from "./ScenicContainerConstructionBuilder";
import type { ScenicContainerConstructionDrawContact } from "./ScenicContainerConstructionDrawContact";

/**
 * What draw prepares for its caller.
 */
export interface IScenicContainerConstructionDrawResult<
  Id extends ScenicContainerConstructionDrawContact,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: ScenicContainerConstructionBuilder<Id>;

  /**
   * The prepared `dimensions` this call returns.
   */
  dimensions: Record<CreateScenicContainerDimension, number>;
}
