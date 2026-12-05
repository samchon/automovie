import type { IBuildingPlansPlanFacade } from "./IBuildingPlansPlanFacade";
import type { IBuildingPlansPlanShape } from "./IBuildingPlansPlanShape";

/**
 * Closed internal choice of interior building or facade mass.
 */
export type IBuildingPlansPlan = IBuildingPlansPlanFacade | IBuildingPlansPlanShape;
