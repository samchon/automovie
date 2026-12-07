import type { IBuildingPlansRegion } from "./IBuildingPlansRegion";

/** The `kind: "facade"` variant of `IPlan`. */
export interface IBuildingPlansPlanFacade {
  readonly kind: "facade";
  readonly region: IBuildingPlansRegion;
  readonly height: number;
  readonly color: string;
}
