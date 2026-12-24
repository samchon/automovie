import type {
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
} from "@automovie/interface";

/** The way to ask one entry, with the inline declarations that lie over it. */
export type IBinding = IAutoMovieCompilerRequest["run"] & {
  /** Lay one more declaration over it. It is copied now. */
  extend(local: IAutoMovieDeclaration): IBinding;
  observe: IAutoMovieCompilerRequest["observe"];

  /** State what a computation reaches as its request. */
  setOwner(owner: IAutoMovieCompilerRequest): void;
};
