import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Select collision shapes after applying joint coordinates. */
export interface IAutoMovieModelSolidsRequest {
  readonly type: "solids";
  readonly state: IAutoMovieModelReader.IState;
  /** Omit for all parts. An empty list selects none. Refuse unknown ids. */
  readonly parts?: readonly string[];
}
