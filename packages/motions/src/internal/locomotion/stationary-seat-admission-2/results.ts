import type { IHandover as IStationarySeatAdmissionHandover } from "../stationary-seat-admission/IHandover";
import type { Results as StationarySeatAdmissionResults } from "../stationary-seat-admission/Results";

/**
 * The admissions this occurrence recorded for the next one, if any.
 */
export function results(
  handover: IStationarySeatAdmissionHandover,
): StationarySeatAdmissionResults | undefined {
  return handover.seating?.last;
}
