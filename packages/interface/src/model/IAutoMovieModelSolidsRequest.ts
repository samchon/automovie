import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Select collision shapes after applying joint coordinates. */
export interface IAutoMovieModelSolidsRequest {
  readonly type: "solids";
  readonly state: IAutoMovieModelReader.IState;
  /** Omit for all parts. An empty list selects none. An unknown id is an error and selects nothing. */
  readonly parts?: readonly string[];
}
