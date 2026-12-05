import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";
import type { IBuildingPlansStair } from "./IBuildingPlansStair";

/** The `kind: "plan"` variant of `IPlan`. */
export interface IBuildingPlansPlanShape {
  readonly kind: "plan";
  readonly levels: readonly IBuildingPlansLevel[];
  readonly stairs: readonly IBuildingPlansStair[];
  readonly wall: number;
  readonly slab: number;
  readonly color: string;
}
