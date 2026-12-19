import type {
  IAutoMovieBody,
  IAutoMovieCompiledModel,
} from "@automovie/interface";

/** What is known of its mass and contact; `null` for a drawn-only model. */
export function describeModelBody(
  model: Pick<
    IAutoMovieCompiledModel,
    | "properties"
    | "friction"
    | "kineticFriction"
    | "restitution"
    | "drag"
    | "contact"
  >,
): IAutoMovieBody | null {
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
