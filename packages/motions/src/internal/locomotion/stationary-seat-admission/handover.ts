import type { Results as StationarySeatAdmissionResults } from "./Results";
import type { IHandover as IStationarySeatAdmissionHandover } from "./IHandover";

/**
 * The preceding preparation can lend its admissions to this occurrence.
 */
export function handover(previous: StationarySeatAdmissionResults | undefined): IStationarySeatAdmissionHandover {
  return {
    seating:
      previous === undefined ? undefined : { previous, last: [], ordinal: 0 },
  };
}
