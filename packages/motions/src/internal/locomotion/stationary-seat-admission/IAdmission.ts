import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { Data } from "./Data";
import type { IPath as IStationarySeatAdmissionPath } from "./IPath";

export interface IAdmission {
  body: IAutoMovieMotionHumanBody;
  data: Data;
  path: IStationarySeatAdmissionPath;
}
