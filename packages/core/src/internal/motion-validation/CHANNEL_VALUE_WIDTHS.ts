import type { IAutoMoviePointerChannel } from "@automovie/interface";

/** Per-keyframe value width of each pointer channel value type. */
export const CHANNEL_VALUE_WIDTHS: Partial<
  Record<IAutoMoviePointerChannel["valueType"], number>
> = {
  scalar: 1,
  vec2: 2,
  vec3: 3,
  vec4: 4,
  quaternion: 4,
};
