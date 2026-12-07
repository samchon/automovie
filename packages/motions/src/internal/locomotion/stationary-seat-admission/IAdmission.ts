import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IInputs } from "./IInputs";
import type { IPath as IStationarySeatAdmissionPath } from "./IPath";

/**
 * One admitted seated arm path with the body and inputs it was admitted for.
 */
export interface IAdmission {
  body: IAutoMovieMotionHumanBody;
  inputs: IInputs;
  path: IStationarySeatAdmissionPath;
}
