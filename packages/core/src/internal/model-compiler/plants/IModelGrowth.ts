import type { IModelGrownLimb } from "./IModelGrownLimb";

/** The limbs of a grown plant and the stretch that set its height. */
export interface IModelGrowth {
  /** The limbs, in the order of their levels. */
  readonly limbs: readonly IModelGrownLimb[];

  /**
   * Metres per unit of its levels along its height: the stated height over the
   * top it grew to.
   */
  readonly scale: number;
}
