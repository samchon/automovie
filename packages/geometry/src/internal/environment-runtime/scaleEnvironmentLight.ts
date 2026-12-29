import type {
  IAutoMovieEnvironmentEmitter,
  IAutoMovieLight,
  IAutoMovieLightShadow,
} from "@automovie/interface";

/**
 * Scale the metric dimensions and shadow clip distances of one light emission by a
 * positive uniform scale factor while preserving photometric intensity (`cd`, `cd/m²`,
 * `lx`), cone angles, directional angular source size, depth bias, map size and color.
 *
 * A `0` range on point or spot lights represents unbounded falloff and stays `0`.
 */
export function scaleEnvironmentLight<
  Light extends IAutoMovieEnvironmentEmitter.IEmission<IAutoMovieLight>,
>(light: Light, scale: number): Light {
  if (scale === 1 || !(scale > 0 && scale < Infinity)) return light;
  switch (light.type) {
    case "point": {
      const nextRange: number =
        light.range > 0 && light.range < Infinity ? light.range * scale : light.range;
      const nextShadow = light.shadow
        ? scaleShadow(light.shadow, scale, false)
        : undefined;
      return {
        ...light,
        range: nextRange,
        ...(nextShadow !== undefined && { shadow: nextShadow }),
      };
    }
    case "spot": {
      const nextRange: number =
        light.range > 0 && light.range < Infinity ? light.range * scale : light.range;
      const nextShadow = light.shadow
        ? scaleShadow(light.shadow, scale, false)
        : undefined;
      return {
        ...light,
        range: nextRange,
        ...(nextShadow !== undefined && { shadow: nextShadow }),
      };
    }
    case "area":
      return {
        ...light,
        width: light.width * scale,
        height: light.height * scale,
      };
    case "directional": {
      const nextShadow = light.shadow
        ? scaleShadow(light.shadow, scale, true)
        : undefined;
      return nextShadow === undefined ? light : { ...light, shadow: nextShadow };
    }
    default:
      return light;
  }
}

function scaleShadow(
  shadow: IAutoMovieLightShadow,
  scale: number,
  isDirectional: boolean,
): IAutoMovieLightShadow {
  const directional: IAutoMovieLightShadow.IDirectional | undefined =
    isDirectional && shadow.directional !== undefined
      ? {
          anchor: {
            x: shadow.directional.anchor.x * scale,
            y: shadow.directional.anchor.y * scale,
            z: shadow.directional.anchor.z * scale,
          },
          left: shadow.directional.left * scale,
          right: shadow.directional.right * scale,
          bottom: shadow.directional.bottom * scale,
          top: shadow.directional.top * scale,
        }
      : shadow.directional;
  return {
    ...shadow,
    normalBias: shadow.normalBias * scale,
    near: shadow.near * scale,
    far: shadow.far * scale,
    ...(!isDirectional && shadow.sourceSize !== undefined
      ? { sourceSize: shadow.sourceSize * scale }
      : {}),
    ...(directional !== undefined ? { directional } : {}),
  };
}
