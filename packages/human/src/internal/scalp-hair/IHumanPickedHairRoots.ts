import type { IHumanHairRoots } from "./IHumanHairRoots";

/** The follicles that a cut draws. */
export interface IHumanPickedHairRoots extends IHumanHairRoots {
  /** Follicles of the scalp that each one stands for, itself included. */
  readonly stands: Float64Array;
}
