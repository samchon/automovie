import { SEATING } from "./SEATING";
import type { IExchange as IStationarySeatAdmissionExchange } from "./IExchange";

/**
 * A handover that carries seated arm admissions between occurrences.
 */
export interface IHandover {
  [SEATING]: IStationarySeatAdmissionExchange | undefined;
}
