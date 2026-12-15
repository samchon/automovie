import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";

/** One branch's poser and the requested model-frame effector rotation. */
export interface IDistalTwistRangeRequest {
  posed: (swivel: number) => AutoMovieCoreHingedArmSwivel.IPoseResult;
  rotation: IAutoMovieQuaternion;
}
