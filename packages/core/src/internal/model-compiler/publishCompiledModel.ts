import type {
  IAutoMovieCompiledModel,
  IAutoMovieModel,
} from "@automovie/interface";

import { describeModelBody } from "./describeModelBody";

/** A compiled model at rest, as a scene and its checks read a model. */
export function publishCompiledModel(
  model: IAutoMovieCompiledModel,
): IAutoMovieModel {
  return {
    id: model.id,
    name: model.name,
    origin: "generated",
    parts: model.parts,
    skeleton: null,
    ...(model.entity === null ? {} : { entity: model.entity }),
    body: describeModelBody(model),
    affordances: model.affordances,
    materials: model.materials,
    ...(Object.keys(model.stems).length === 0 ? {} : { stems: model.stems }),
    ...(model.images.length === 0 ? {} : { images: model.images }),
    ...(model.acoustic === undefined ? {} : { acoustic: model.acoustic }),
    asset: null,
  };
}
