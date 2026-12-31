import type {
  IAutoMovieCompilerLocation,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";

/** Register one root occurrence as a top-level part-model declaration. */
export function declarePartModel(
  id: string,
  root: IAutoMoviePartUse,
  location?: IAutoMovieCompilerLocation,
): IAutoMoviePartModel {
  return location !== undefined
    ? { type: "part-model", id, root, location }
    : { type: "part-model", id, root };
}
