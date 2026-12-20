import type {
  AutoMovieLightProperty,
  IAutoMovieLightChannelProperty,
} from "@automovie/interface";

import { animatedLightProperties } from "../internal/animation-channels/animatedLightProperties";

/**
 * Every animatable light property, keyed by the pointer's last segment.
 *
 * The record is total over {@link AutoMovieLightProperty}, so a new property
 * without a `carries` and `write` pair does not compile.
 */
export const AutoMovieGeometryLightChannelProperties: Readonly<
  Record<AutoMovieLightProperty, IAutoMovieLightChannelProperty>
> = animatedLightProperties;
