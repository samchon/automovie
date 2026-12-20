import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Measure one line at this pose. */
export interface IAutoMovieModelSpanRequest {
  readonly type: "span";
  readonly state: IAutoMovieModelReader.IState;
  readonly line: string;
}
