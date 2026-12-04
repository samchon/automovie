import type { Dimension } from "../createScenicContainer";

import type { DrawContact } from "./DrawContact";
import type { Builder } from "./Builder";

/**
 * What draw prepares for its caller.
 */
export interface IDrawResult<Id extends DrawContact> {
  /*
   * The prepared `builder` this call returns.
   */
  builder: Builder<Id>;

  /*
   * The prepared `dimensions` this call returns.
   */
  dimensions: Record<Dimension, number>;
}
