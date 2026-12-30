import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";

import { sameContent } from "./sameContent";

/**
 * Within one declaration, keep the first model definition and refer to it on reuse.
 *
 * A model written again counts as the same one, wherever it was written. One that only
 * takes the id of another is given as it is, so that the compiler reports the collision.
 */
export function shareModels(): (
  model: IAutoMovieEnvironmentModelSource,
) => IAutoMovieEnvironmentModelSource {
  const declared: Map<string, IAutoMovieEnvironmentModelSource> = new Map();
  return (model) => {
    // Missing sources own no id. Keep them at the occurrence that needs a model.
    if (!model || "part" in model || model.type === "reference") return model;
    const first: IAutoMovieEnvironmentModelSource | undefined = declared.get(model.id);
    if (first === undefined) {
      declared.set(model.id, model);
      return model;
    }
    if (
      first !== model &&
      !sameContent({ ...first, location: undefined }, { ...model, location: undefined })
    )
      return model;
    return {
      type: "reference",
      target: model.type,
      id: model.id,
      location: model.location,
    };
  };
}
