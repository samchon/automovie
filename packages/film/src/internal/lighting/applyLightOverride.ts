import type {
  IAutoMovieLightBase,
  IAutoMovieLight,
  IAutoMovieTransform,
  IAutoMovieLightOverride,
} from "@automovie/interface";

/**
 * Construct a light record of the staged kind with the supplied overrides.
 *
 * Apply only the fields that kind carries. Preserve unanimated nested fields
 * and any staged shadow policy. The returned light is a new wrapper.
 */
export function applyLightOverride(
  light: IAutoMovieLight,
  override: IAutoMovieLightOverride,
): IAutoMovieLight {
  const base: IAutoMovieLightBase = {
    id: light.id,
    transform: applyLightTransformOverride(light.transform, override),
    color: override.color ?? light.color,
    intensity: override.intensity ?? light.intensity,
    ...(light.castShadow === undefined ? {} : { castShadow: light.castShadow }),
    ...(light.shadow === undefined ? {} : { shadow: light.shadow }),
  };
  switch (light.type) {
    case "directional":
      return { ...base, type: "directional" };
    case "point":
      return { ...base, type: "point", range: override.range ?? light.range };
    case "spot":
      return {
        ...base,
        type: "spot",
        range: override.range ?? light.range,
        coneAngle: override.coneAngle ?? light.coneAngle,
      };
    // @todo `IAutoMovieLightOverride` and the light channels have no width and
    // height. Once they do, a track sizes the panel here.
    case "area":
      return {
        ...base,
        type: "area",
        width: light.width,
        height: light.height,
      };
  }
}

// Preserve staged transform identity when neither animated channel moved.
function applyLightTransformOverride(
  transform: IAutoMovieTransform,
  override: IAutoMovieLightOverride,
): IAutoMovieTransform {
  return override.position === undefined && override.rotation === undefined
    ? transform
    : {
        translation: override.position ?? transform.translation,
        rotation: override.rotation ?? transform.rotation,
        scale: transform.scale,
      };
}
