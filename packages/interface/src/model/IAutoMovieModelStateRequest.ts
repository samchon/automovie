import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Resolve followers from leader coordinates. */
export interface IAutoMovieModelStateRequest {
  readonly type: "state";
  readonly state: IAutoMovieModelReader.IState;
}
