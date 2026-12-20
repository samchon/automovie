import type { IAutoMovieCompilerReference } from "./IAutoMovieCompilerReference";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/** Own an inline declaration or refer to a shared one in the requested family. */
export type IAutoMovieCompilerUse<Node extends IAutoMovieDeclaration> =
  | Node
  | IAutoMovieCompilerReference<Node["type"]>;
