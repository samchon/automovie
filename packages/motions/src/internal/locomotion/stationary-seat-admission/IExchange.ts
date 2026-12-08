import type { IAdmission as IStationarySeatAdmissionAdmission } from "./IAdmission";
import type { Results as StationarySeatAdmissionResults } from "./Results";

/**
 * The seated admissions one occurrence lends and those it records, by command ordinal.
 */
export interface IExchange {
  previous: StationarySeatAdmissionResults | undefined;
  last: (IStationarySeatAdmissionAdmission | undefined)[];
  ordinal: number;
}
