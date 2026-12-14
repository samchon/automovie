import type { IBuildingPlansStair } from "./IBuildingPlansStair";
import type { IBuildingPreparedLevel } from "./IBuildingPreparedLevel";

/** The `kind: "plan"` variant of `IPlan`. */
export interface IBuildingPlansPlanShape {
  readonly kind: "plan";
  readonly levels: readonly IBuildingPreparedLevel[];
  readonly stairs: readonly IBuildingPlansStair[];
  readonly wall: number;
  readonly slab: number;
  readonly color: string;
}
