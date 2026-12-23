import { F1_PARAMETERS } from "../F1_PARAMETERS";
import { F_AVERAGE_PARAMETERS } from "../F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../M_AVERAGE_PARAMETERS";
import type { IHumanCapturePerson } from "./IHumanCapturePerson";
import { F_FINISHED_PARAMETERS } from "./skin-appearance/F_FINISHED_PARAMETERS";

/** Every person the capture subjects offer, by the parameters that define it. */
export const HUMAN_CAPTURE_PEOPLE: Readonly<Record<string, IHumanCapturePerson>> = {
  "f-drawn": { shape: "f-drawn", parameters: F1_PARAMETERS, drawn: true },
  "f-drawn-finished": {
    shape: "f-drawn",
    parameters: { ...F1_PARAMETERS, pigmentation: F_FINISHED_PARAMETERS.pigmentation, appearance: F_FINISHED_PARAMETERS.appearance },
    drawn: true,
  },
  "f-average": { shape: "f-average", parameters: F_AVERAGE_PARAMETERS },
  "f-finished": { shape: "f-average", parameters: F_FINISHED_PARAMETERS },
  "m-average": { shape: "m-average", parameters: M_AVERAGE_PARAMETERS },
};
