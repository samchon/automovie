import type { IHandover as IPreparePaceHumanMotionHandover } from "./IHandover";
import type { IResults as IPreparePaceHumanMotionResults } from "./IResults";
import { results as stationarySeatAdmissionResults } from "../../locomotion/stationary-seat-admission-2/results";

export function results(handover: IPreparePaceHumanMotionHandover): IPreparePaceHumanMotionResults {
  return {
    arms: handover.last,
    seats: stationarySeatAdmissionResults(handover),
  };
}
