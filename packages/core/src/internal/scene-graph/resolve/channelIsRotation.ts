import { IAutoMovieChannel } from "@automovie/interface";

import { admitChannel } from "../../animation-channels/admitChannel";

/**
 * Decide whether an admitted channel carries quaternion rotation values.
 *
 * A node rotation path or a pointer channel typed as quaternion is
 * rotational. Invalid channel descriptions throw.
 */
export function channelIsRotation(channel: IAutoMovieChannel): boolean {
  admitChannel(channel);
  return channel.kind === "node"
    ? channel.path === "rotation"
    : channel.valueType === "quaternion";
}
