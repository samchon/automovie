import type { AutoMovieLightProperty } from "@automovie/interface";

import { animatedLightProperties } from "../animatedLightProperties";

/** Admit only the property table's own keys. */
export function isAnimatedLightProperty(
  property: string,
): property is AutoMovieLightProperty {
  return Object.hasOwn(animatedLightProperties, property);
}
