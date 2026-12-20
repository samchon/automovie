import type { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** One branch's poser and the requested model-frame effector rotation. */
export interface IDistalTwistRangeRequest {
  posed: (swivel: number) => AutoMovieGeometryHingedArmSwivel.IPoseResult;
  rotation: IAutoMovieQuaternion;
}
