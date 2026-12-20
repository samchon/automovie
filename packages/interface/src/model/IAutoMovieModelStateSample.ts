import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Resolved joint coordinates including followers. */
export interface IAutoMovieModelStateSample {
  readonly type: "state";
  readonly state: IAutoMovieModelReader.IState;
}
