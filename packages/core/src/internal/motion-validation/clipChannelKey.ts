import type { IAutoMovieChannel } from "@automovie/interface";

/**
 * Key the target a clip track writes, as the scene-graph resolver keys its
 * sample map: a node target by its node and transform path, a pointer target
 * by its pointer text, under disjoint `node:` and `ptr:` prefixes.
 *
 * Unlike that resolver it admits nothing, so validation reports a malformed
 * channel on its own path instead of throwing here. Two tracks share a key
 * exactly when the resolver would let the later overwrite the earlier.
 */
export function clipChannelKey(channel: IAutoMovieChannel): string {
  return channel.kind === "node"
    ? `node:${channel.node}:${channel.path}`
    : `ptr:${channel.pointer}`;
}
