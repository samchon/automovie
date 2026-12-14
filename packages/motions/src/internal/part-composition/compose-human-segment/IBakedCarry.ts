import type { IBakedCarryArm } from "./IBakedCarryArm";

/** Constant chest-carried arm poses and admission status precomputed during settlement. */
export interface IBakedCarry {
  readonly admitted: boolean;
  readonly leftArm?: IBakedCarryArm;
  readonly rightArm?: IBakedCarryArm;
}
