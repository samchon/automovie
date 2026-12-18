import type {
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModel,
} from "@automovie/interface";

/**
 * Read a supplied model or environment model source as a source the environment
 * compiler admits.
 *
 * A source is passed through so a declared model is compiled and its form shared
 * by the Model compiler; a finished model is supplied as compiled.
 */
export function declareModelSource(
  model: IAutoMovieModel | IAutoMovieEnvironmentModelSource,
): IAutoMovieEnvironmentModelSource {
  return "type" in model ? model : { type: "compiled", model };
}

/** The model or declaration identity that runs a finding about the supplied model. */
export function declareModelName(
  model: IAutoMovieModel | IAutoMovieEnvironmentModelSource,
): string {
  if (!("type" in model)) return model.id;
  return model.type === "compiled"
    ? model.model.id
    : (model.declaration.id ?? model.declaration.dimensions.family);
}
