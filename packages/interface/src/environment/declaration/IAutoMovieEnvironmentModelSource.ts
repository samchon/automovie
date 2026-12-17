import type { IAutoMovieEnvironmentModelSourceCompiled } from "./IAutoMovieEnvironmentModelSourceCompiled";
import type { IAutoMovieEnvironmentModelSourceDeclared } from "./IAutoMovieEnvironmentModelSourceDeclared";

/** The model an environment places: a declaration, or a finished model. */
export type IAutoMovieEnvironmentModelSource =
  | IAutoMovieEnvironmentModelSourceDeclared
  | IAutoMovieEnvironmentModelSourceCompiled;
