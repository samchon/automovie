import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IHandover as IStationarySeatAdmissionHandover } from "../../locomotion/stationary-seat-admission/IHandover";

export interface IHandover
  extends
    IAutoMovieMotionHumanActionContext.IHandover,
    IStationarySeatAdmissionHandover {}
