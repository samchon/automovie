import type { IAutoMovieChannel } from "@automovie/interface";

/*
 * Key the target a channel writes: a node target by its node and transform
 * path, a pointer target by its pointer text, under disjoint `node:` and `ptr:`
 * prefixes. It admits nothing, so callers that validate report a malformed
 * channel on their own path.
 */
export function channelTargetKey(channel: IAutoMovieChannel): string {
  return channel.kind === "node"
    ? `node:${channel.node}:${channel.path}`
    : `ptr:${channel.pointer}`;
}
