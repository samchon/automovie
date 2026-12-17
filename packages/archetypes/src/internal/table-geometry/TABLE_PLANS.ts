import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import type { ITablePlanInputs } from "./ITablePlanInputs";
import type { ITablePlanOutputs } from "./ITablePlanOutputs";
import type { ITableTopFace } from "./ITableTopFace";
import { TABLE_SOLIDS } from "./TABLE_SOLIDS";
import { compileTablePlan } from "./compileTablePlan";

/** One structural program per stock declaration. Only a reader owns bound data. */
export const TABLE_PLANS: ReadonlyMap<
  ITableTopFace["solids"],
  IArchetypePlan<ITablePlanInputs, ITablePlanOutputs>
> = new Map(
  Object.values(TABLE_SOLIDS).map((solids) => [
    solids,
    compileTablePlan(solids),
  ]),
);
