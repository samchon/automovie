import type { IHandover as IStationarySeatAdmissionHandover } from "../stationary-seat-admission/IHandover";
import type { Results as StationarySeatAdmissionResults } from "../stationary-seat-admission/Results";
import { SEATING } from "../stationary-seat-admission/SEATING";

export function results(handover: IStationarySeatAdmissionHandover): StationarySeatAdmissionResults | undefined {
  return handover[SEATING]?.last;
}
