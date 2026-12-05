import type { IExchange as IStationarySeatAdmissionExchange } from "./IExchange";

/**
 * A handover that carries seated arm admissions between occurrences.
 */
export interface IHandover {
  /** The admissions this occurrence borrows and records; none before the first. */
  seating: IStationarySeatAdmissionExchange | undefined;
}
