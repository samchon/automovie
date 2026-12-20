import { IAutoMovieChannel } from "@automovie/interface";

import { admitChannel } from "../../animation-channels/admitChannel";
import { channelTargetKey } from "./channelTargetKey";

/**
 * Build a canonical sample-map key for an admitted channel.
 *
 * Node targets use the node identifier and transform path. Pointer targets
 * use their pointer text. The two kinds have distinct prefixes.
 */
export function channelKey(channel: IAutoMovieChannel): string {
  admitChannel(channel);
  return channelTargetKey(channel);
}
