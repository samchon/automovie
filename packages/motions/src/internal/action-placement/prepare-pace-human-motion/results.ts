import { results as stationarySeatAdmissionResults } from "../../locomotion/stationary-seat-admission-2/results";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./IHandover";
import type { IResults as IPreparePaceHumanMotionResults } from "./IResults";

export function results(
  handover: IPreparePaceHumanMotionHandover,
): IPreparePaceHumanMotionResults {
  return {
    fixed: handover.fixed,
    arms: handover.last,
    seats: stationarySeatAdmissionResults(handover),
    mount: handover.mount,
    ...(handover.dependent === true ? { dependent: true } : {}),
  };
}
