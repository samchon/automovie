import type {
  IAutoMovieCompilerModel,
  IAutoMovieDeclaration,
} from "@automovie/interface";

/** Reference or identifier of a declared model used for skin solving. */
export type SkinModel = Exclude<
  IAutoMovieCompilerModel.ISource,
  IAutoMovieDeclaration
>;
