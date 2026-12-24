import type { IAutoMovieLightChannelBounds } from "@automovie/interface";

import type { IChannelField } from "./IChannelField";

/** State a number that may change while the record plays. */
export function numberChannel(
  unit: string,
  bounds: IAutoMovieLightChannelBounds,
): IChannelField.IValue<"number"> {
  return { type: "value", value: "number", unit, bounds };
}
