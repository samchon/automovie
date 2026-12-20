import type { IAutoMovieChannel } from "@automovie/interface";

import { CHANNEL_VALUE_WIDTHS } from "./CHANNEL_VALUE_WIDTHS";
import { NODE_CHANNEL_WIDTHS } from "./NODE_CHANNEL_WIDTHS";

/**
 * Read a channel's fixed component width, leaving weights undefined.
 */
export function channelValueWidth(
  channel: IAutoMovieChannel,
): number | undefined {
  return channel.kind === "node"
    ? NODE_CHANNEL_WIDTHS[channel.path]
    : CHANNEL_VALUE_WIDTHS[channel.valueType];
}
