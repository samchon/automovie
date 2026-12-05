import type { Results as StationarySeatAdmissionResults } from "./Results";
import type { IAdmission as IStationarySeatAdmissionAdmission } from "./IAdmission";

export interface IExchange {
  previous: StationarySeatAdmissionResults | undefined;
  last: (IStationarySeatAdmissionAdmission | undefined)[];
  ordinal: number;
}
