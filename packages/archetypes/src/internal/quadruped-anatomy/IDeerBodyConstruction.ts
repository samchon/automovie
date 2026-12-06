import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";

export interface IDeerBodyConstruction extends IQuadrupedBodyProfileConstruction {
  /**
   * Unmeasured distal limb control / height.
   */
  distalLength: number;

  /**
   * Straight neck control length / height.
   */
  neckLength: number;

  /**
   * Neck radius / height.
   */
  neckRadius: number;

  /**
   * Short tail length / height.
   */
  tailLength: number;
}
