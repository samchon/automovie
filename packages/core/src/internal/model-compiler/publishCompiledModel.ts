import type {
  IAutoMovieBody,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
} from "@automovie/interface";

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
    body: describeBody(model),
    affordances: model.affordances,
    materials: model.materials,
    ...(Object.keys(model.stems).length === 0 ? {} : { stems: model.stems }),
    ...(model.images.length === 0 ? {} : { images: model.images }),
    ...(model.acoustic === undefined ? {} : { acoustic: model.acoustic }),
    asset: null,
  };
}

/** What is known of its mass and contact; `null` for a drawn-only model. */
function describeBody(model: IAutoMovieCompiledModel): IAutoMovieBody | null {
  if (model.properties === null) return null;
  return {
    mass: model.properties.mass,
    centerOfMass: model.properties.centerOfMass,
    ...(model.friction === null ? {} : { friction: model.friction }),
    ...(model.kineticFriction === null
      ? {}
      : { kineticFriction: model.kineticFriction }),
    ...(model.restitution === null ? {} : { restitution: model.restitution }),
    ...(model.drag === null ? {} : { drag: model.drag }),
    ...(model.contact === null ? {} : { contact: model.contact }),
  };
}
