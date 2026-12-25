import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * The joint coordinates of a model. A request states the leaders, and its answer
 * holds every joint, with the followers resolved.
 */
export interface IAutoMovieModelJointState {
  readonly type: "state";
  readonly state: IAutoMovieModelReader.IState;
}
