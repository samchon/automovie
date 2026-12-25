import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";
import type { IAutoMovieModelPlace } from "./IAutoMovieModelPlace";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Posed parts and affordances in model metres. */
export interface IAutoMovieModelPoseSample {
  readonly type: "pose";
  readonly state: IAutoMovieModelReader.IState;
  readonly parts: readonly IAutoMovieModelPart[];
  readonly affordances: readonly IAutoMovieModelPlace[];
}
