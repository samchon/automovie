import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";

/** One branch's poser and the requested model-frame effector rotation. */
export interface IDistalTwistRangeRequest {
  posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult;
  rotation: IAutoMovieQuaternion;
}
