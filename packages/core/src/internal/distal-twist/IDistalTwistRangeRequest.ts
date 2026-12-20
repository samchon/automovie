import type { AutoMovieGeometryHingedArmSwivel } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** One branch's poser and the requested model-frame effector rotation. */
export interface IDistalTwistRangeRequest {
  posed: (swivel: number) => AutoMovieGeometryHingedArmSwivel.IPoseResult;
  rotation: IAutoMovieQuaternion;
}
