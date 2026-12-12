import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

import type { Results as StationarySeatAdmissionResults } from "../../locomotion/stationary-seat-admission/Results";
import type { IMountAdmission } from "../../rider-placement/mount-transfers/IMountAdmission";

export interface IResults {
  arms: readonly IAutoMovieMotionHumanArmPlanned.IWarm[];
  seats: StationarySeatAdmissionResults | undefined;
  mount?: IMountAdmission | undefined;
}
