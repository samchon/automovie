import type { IArchetypeBinding } from "../model-assembly/IArchetypeBinding";
import type { ICarPlanInputs } from "./ICarPlanInputs";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";

/** Private results of one admitted vehicle edit. */
export type CarPlanBinding = IArchetypeBinding<ICarPlanInputs, ICarPlanOutputs>;
