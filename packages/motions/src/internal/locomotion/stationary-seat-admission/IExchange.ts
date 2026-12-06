import type { Results as StationarySeatAdmissionResults } from "./Results";
import type { IAdmission as IStationarySeatAdmissionAdmission } from "./IAdmission";

/**
 * The seated admissions one occurrence lends and those it records, by command ordinal.
 */
export interface IExchange {
  previous: StationarySeatAdmissionResults | undefined;
  last: (IStationarySeatAdmissionAdmission | undefined)[];
  ordinal: number;
}
