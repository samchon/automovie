import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Pose the parts at these joint coordinates. */
export interface IAutoMovieModelPoseRequest {
  readonly type: "pose";
  readonly state: IAutoMovieModelReader.IState;
}
