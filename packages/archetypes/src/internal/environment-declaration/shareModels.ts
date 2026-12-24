import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";

/**
 * Make a function that gives a model as it is the first time and a reference to it from
 * then on, for a declaration that uses one model in several places.
 */
export function shareModels(): (
  model: IAutoMovieEnvironmentModelSource,
) => IAutoMovieEnvironmentModelSource {
  const declared: Set<IAutoMovieEnvironmentModelSource> = new Set();
  return (model) => {
    if (model.type === "reference" || !declared.has(model)) {
      declared.add(model);
      return model;
    }
    return {
      type: "reference",
      target: model.type,
      id: model.id,
      location: model.location,
    };
  };
}
