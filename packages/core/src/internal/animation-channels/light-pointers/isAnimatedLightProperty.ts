import { AutoMovieGeometryAnimationChannelsOperations } from "@automovie/geometry";
import type { AutoMovieLightProperty } from "@automovie/interface";

const animatedLightProperties = AutoMovieGeometryAnimationChannelsOperations.animatedLightProperties;

/** Admit only the property table's own keys. */
export function isAnimatedLightProperty(
  property: string,
): property is AutoMovieLightProperty {
  return Object.hasOwn(animatedLightProperties, property);
}
