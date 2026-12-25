import type { IHumanHairRoots } from "./IHumanHairRoots";

/** The follicles that a cut draws. */
export interface IHumanPickedHairRoots extends IHumanHairRoots {
  /** Follicles of the scalp that each one stands for, itself included. */
  readonly stands: Float64Array;

  /**
   * Places of the follicles that are not drawn and lie nearest to each one, three numbers
   * each, figure metres. Omitted, they lie about it by chance.
   */
  readonly others?: readonly (readonly number[])[];
}
