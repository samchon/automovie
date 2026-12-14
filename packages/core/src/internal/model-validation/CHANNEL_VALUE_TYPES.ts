import type { AutoMovieChannelValueType } from "@automovie/interface";

export const CHANNEL_VALUE_TYPES: Set<AutoMovieChannelValueType> =
  new Set<AutoMovieChannelValueType>([
    "scalar",
    "vec2",
    "vec3",
    "vec4",
    "quaternion",
    "weights",
  ]);
