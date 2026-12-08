import type { IAutoMovieMotionHumanGrip } from "@automovie/interface";

import type { IHumanGripChoiceChosen } from "../grasp/IHumanGripChoiceChosen";

/** The fitted wrist and angles of a calibrated capsule grasp. */
export interface ICalibratedGrip {
  chosen: IHumanGripChoiceChosen;
  closure: IAutoMovieMotionHumanGrip.ICloseResult;
}
