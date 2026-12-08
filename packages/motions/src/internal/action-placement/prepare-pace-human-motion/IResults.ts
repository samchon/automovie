import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

import type { Results as StationarySeatAdmissionResults } from "../../locomotion/stationary-seat-admission/Results";

export interface IResults {
  arms: readonly IAutoMovieMotionHumanArmPlanned.IWarm[];
  seats: StationarySeatAdmissionResults | undefined;
}
