import type { AutoMovieChannelValueType } from "@automovie/interface";

import type { IChannelField } from "./IChannelField";

/** How many numbers a sample of each kind of value has. */
export const CHANNEL_SHAPES: Readonly<
  Record<IChannelField.IValue["value"], AutoMovieChannelValueType>
> = {
  number: "scalar",
  flag: "scalar",
  vector: "vec3",
  color: "vec3",
  rotation: "quaternion",
};
