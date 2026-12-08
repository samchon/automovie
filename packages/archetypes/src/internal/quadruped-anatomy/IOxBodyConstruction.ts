import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";

export interface IOxBodyConstruction extends IQuadrupedBodyProfileConstruction {
  /**
   * Unmeasured fourth limb bar / withers height.
   */
  distalLength: number;

  /**
   * Neck cylinder radius / reported forehead width.
   */
  neckRadius: number;
}
