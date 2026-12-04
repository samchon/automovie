import type { IHumanWalkPlan } from "./IHumanWalkPlan";

/*
 * A walk planned.
 */
export interface IPlannedWalk {
  /*
   * Planned.
   */
  success: true;

  /*
   * The footfalls.
   */
  plan: IHumanWalkPlan;
}
