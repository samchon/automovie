import type { IArchetypeBinding } from "../model-assembly/IArchetypeBinding";
import type { ITableDraw } from "./ITableDraw";
import type { ITablePlanInputs } from "./ITablePlanInputs";
import type { ITablePlanOutputs } from "./ITablePlanOutputs";
import type { ITableTopFace } from "./ITableTopFace";

/** Private facts bound to one admitted table, extended on successful requests. */
export interface ITableSnapshot {
  table: ITableDraw;
  top?: ITableTopFace;
  binding?: IArchetypeBinding<ITablePlanInputs, ITablePlanOutputs>;
}
