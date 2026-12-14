import type {
  IAutoMovieRenderSubject,
  IAutoMovieRenderSubjectOfShot,
} from "@automovie/interface";

export function renderSubjectOfShot(
  props: IAutoMovieRenderSubjectOfShot.IProps,
): IAutoMovieRenderSubject {
  return {
    scene: props.compiled.scene,
    models: props.compiled.models,
    environments: props.compiled.builtEnvironments ?? [],
    instanceSets: props.compiled.instanceSets,
    formations: props.compiled.formations,
    effects: props.compiled.effects,
    waterBodies: props.waterBodies ?? [],
    softBodies: props.softBodies ?? [],
    plantings: props.plantings ?? [],
    textures: props.textures ?? [],
    surfaceGraphics: props.compiled.shot.surfaceGraphics ?? [],
    fonts: props.compiled.shot.fonts ?? [],
    flames: props.compiled.shot.flames ?? [],
    textureResidency: props.textureResidency,
  };
}
