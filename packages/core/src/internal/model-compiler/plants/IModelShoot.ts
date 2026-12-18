import type { IModelGrownLimb } from "./IModelGrownLimb";

/** Where a limb bears a limb or a leaf. */
export interface IModelShoot extends IModelGrownLimb.IRing {
  /** Share of the bearing limb's length from its base. */
  readonly at: number;

  /** Turn about the bearing limb, degrees. */
  readonly turn: number;
}
