import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import type { ScenicContainerConstructionDrawContact } from "./ScenicContainerConstructionDrawContact";
import type { ScenicContainerConstructionBuilder } from "./ScenicContainerConstructionBuilder";

/**
 * What draw prepares for its caller.
 */
export interface IScenicContainerConstructionDrawResult<Id extends ScenicContainerConstructionDrawContact> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: ScenicContainerConstructionBuilder<Id>;

  /**
   * The prepared `dimensions` this call returns.
   */
  dimensions: Record<CreateScenicContainerDimension, number>;
}
