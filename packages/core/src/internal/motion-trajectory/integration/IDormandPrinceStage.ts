import type { IDormandPrinceSum } from "./IDormandPrinceSum";

/**
 * One stage of the pair.
 */
export interface IDormandPrinceStage {
  /**
   * Its node, the share of the step it sits at.
   */
  node: number;

  /**
   * Its coefficients over the earlier stages.
   */
  row: readonly number[];

  /**
   * Its weighted sum of the rotation-vector rates.
   */
  sum: IDormandPrinceSum;
}
