import { SEATING } from "./SEATING";
import type { IExchange as IStationarySeatAdmissionExchange } from "./IExchange";

export interface IHandover {
  [SEATING]: IStationarySeatAdmissionExchange | undefined;
}
