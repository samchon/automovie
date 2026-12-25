import type { IAutoMovieCompilerUse } from "../../compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSuppliedModel,
} from "../../model";

/** A placement owns its own frame even when two entries share a model. */
export type IAutoMovieEnvironmentModelSource = IAutoMovieCompilerUse<
  IAutoMovieModelDeclaration | IAutoMovieSuppliedModel
>;
