import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";

import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";

/** Wrap only raw parts and part references, retaining the caller's use or model. */
export function asCarModel(
  model: AutoMovieEnvironmentTrack.ICar["model"],
): IAutoMovieEnvironmentModelSource {
  if (!model) return model;
  return "part" in model || model.type === "model" || model.type === "supplied-model" ||
    (model.type === "reference" && model.target !== "part-model")
    ? model
    : { part: model };
}
