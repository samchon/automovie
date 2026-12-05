import type { AutoMovieLightProperty } from "@automovie/interface";
import {
  AutoMovieEngineLightChannelProperties,
} from "../../../resolve/AutoMovieEngineLightChannelProperties";

/** Admit only the property table's own keys. */
export function isAnimatedLightProperty(
  property: string,
): property is AutoMovieLightProperty {
  return Object.hasOwn(AutoMovieEngineLightChannelProperties, property);
}
