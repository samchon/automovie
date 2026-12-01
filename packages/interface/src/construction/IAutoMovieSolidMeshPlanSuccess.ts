import type { IAutoMovieSolidMeshPlan } from "./IAutoMovieSolidMeshPlan";

/** A completed plan. */
export interface IAutoMovieSolidMeshPlanSuccess {
  /** The plan was made. */
  success: true;

  /** The plan. */
  value: IAutoMovieSolidMeshPlan.IPlan;
}
