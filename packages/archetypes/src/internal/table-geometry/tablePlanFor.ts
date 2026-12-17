import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import type { ITablePlanInputs } from "./ITablePlanInputs";
import type { ITablePlanOutputs } from "./ITablePlanOutputs";
import type { ITableTopFace } from "./ITableTopFace";
import { TABLE_PLANS } from "./TABLE_PLANS";
import { compileTablePlan } from "./compileTablePlan";

/** A reordered or replaced declaration gets its own private evaluation order. */
export function tablePlanFor(
  top: ITableTopFace,
): IArchetypePlan<ITablePlanInputs, ITablePlanOutputs> {
  return TABLE_PLANS.get(top.solids) ?? compileTablePlan(top.solids);
}
