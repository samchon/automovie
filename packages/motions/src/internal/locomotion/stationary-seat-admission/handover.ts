import type { Results as StationarySeatAdmissionResults } from "./Results";
import type { IHandover as IStationarySeatAdmissionHandover } from "./IHandover";
import { SEATING } from "./SEATING";

/**
 * The preceding preparation can lend its admissions to this occurrence.
 */
export function handover(previous: StationarySeatAdmissionResults | undefined): IStationarySeatAdmissionHandover {
  return {
    [SEATING]:
      previous === undefined ? undefined : { previous, last: [], ordinal: 0 },
  };
}
