import type { IAutoMovieCompilerRequest, IAutoMovieDeclaration } from "@automovie/interface";

/** Extend a captured lexical chain without reading its callers' data again. */
export type IBinding = IAutoMovieCompilerRequest["run"] & {
  extend(local: IAutoMovieDeclaration): IBinding;
  observe: IAutoMovieCompilerRequest["observe"];
  setOwner(owner: IAutoMovieCompilerRequest): void;
};
