import type { IArchetypeBinding } from "../model-assembly/IArchetypeBinding";
import type { ISedanInputs } from "./ISedanInputs";
import type { ISedanOutputs } from "./ISedanOutputs";

/** Private results of one admitted sedan edit. */
export type SedanBinding = IArchetypeBinding<ISedanInputs, ISedanOutputs>;
