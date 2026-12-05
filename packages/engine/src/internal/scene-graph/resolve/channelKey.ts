import { IAutoMovieChannel } from "@automovie/interface";
import { admitChannel } from "../../animation-channels/admitChannel";

/**
 * Build a canonical sample-map key for an admitted channel.
 *
 * Node targets use the node identifier and transform path. Pointer targets
 * use their pointer text. The two kinds have distinct prefixes.
 */
export function channelKey(channel: IAutoMovieChannel): string {
  admitChannel(channel);
  return channel.kind === "node"
    ? `node:${channel.node}:${channel.path}`
    : `ptr:${channel.pointer}`;
}
