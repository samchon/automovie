import type {
  AutoMovieLightProperty,
  IAutoMovieLightChannelProperty,
} from "@automovie/interface";
import { animatedLightProperties } from "../internal/animation-channels/animatedLightProperties";

/**
 * Every animatable light property, keyed by the pointer's last segment.
 *
 * Total over {@link AutoMovieLightProperty}: adding a member to that union
 * without giving it a `carries`/`write` pair does not compile, which is how a
 * widened contract cannot outrun its applier.
 */
export const AutoMovieEngineLightChannelProperties: Readonly<
  Record<AutoMovieLightProperty, IAutoMovieLightChannelProperty>
> = animatedLightProperties;
