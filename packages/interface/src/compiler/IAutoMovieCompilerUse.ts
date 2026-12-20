import type { IAutoMovieCompilerNode } from "./IAutoMovieCompilerNode";
import type { IAutoMovieCompilerReference } from "./IAutoMovieCompilerReference";

/** Own an inline declaration or refer to a shared one in the requested family. */
export type IAutoMovieCompilerUse<Node extends IAutoMovieCompilerNode> =
  | Node
  | IAutoMovieCompilerReference;
