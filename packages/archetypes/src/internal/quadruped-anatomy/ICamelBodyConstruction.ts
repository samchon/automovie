import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";

export interface ICamelBodyConstruction extends IQuadrupedBodyProfileConstruction {
  /**
   * Unknown tail's authored length / withers height.
   */
  tailLength: number;
}
