import { F1_PARAMETERS } from "../F1_PARAMETERS";
import { F_AVERAGE_PARAMETERS } from "../F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../M_AVERAGE_PARAMETERS";
import type { IHumanCapturePerson } from "./IHumanCapturePerson";
import { F_FINISHED_PARAMETERS } from "./skin-appearance/F_FINISHED_PARAMETERS";

/**
 * Every person the capture subjects offer, by the parameters that define it. All of them are
 * adults, whose sources give no age that a parameter could state.
 */
export const HUMAN_CAPTURE_PEOPLE: Readonly<Record<string, IHumanCapturePerson>> = {
  f1: { shape: "f1", parameters: F1_PARAMETERS, adult: true },
  "f1-finished": {
    shape: "f1", adult: true,
    parameters: { ...F1_PARAMETERS, pigmentation: F_FINISHED_PARAMETERS.pigmentation, appearance: F_FINISHED_PARAMETERS.appearance },
  },
  "f-average": { shape: "f-average", parameters: F_AVERAGE_PARAMETERS, adult: true },
  "f-finished": { shape: "f-average", parameters: F_FINISHED_PARAMETERS, adult: true },
  "m-average": { shape: "m-average", parameters: M_AVERAGE_PARAMETERS, adult: true },
};
