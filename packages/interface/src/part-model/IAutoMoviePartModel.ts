import type { IAutoMovieCompilerNode } from "../compiler/IAutoMovieCompilerNode";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/** Top-level registered part-model declaration binding a root occurrence under a stable id. */
export interface IAutoMoviePartModel extends IAutoMovieCompilerNode {
  readonly type: "part-model";

  /** Root part occurrence instantiated when this model is evaluated or referenced. */
  readonly root: IAutoMoviePartUse;
}
