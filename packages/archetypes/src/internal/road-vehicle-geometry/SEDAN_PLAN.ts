import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import type { ISedanInputs } from "./ISedanInputs";
import type { ISedanOutputs } from "./ISedanOutputs";
import { compileSedanPlan } from "./compileSedanPlan";

/** Shared dependency order. Only a reader's own binding holds results. */
export const SEDAN_PLAN: IArchetypePlan<ISedanInputs, ISedanOutputs> = compileSedanPlan();
