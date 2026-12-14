import { IAutoMovieClip } from "@automovie/interface";

/**
 * Ids of every node an object-motion track translates.
 */
export function translatedNodes(clips: readonly IAutoMovieClip[]): Set<string> {
  const nodes: Set<string> = new Set();
  for (const clip of clips)
    for (const track of clip.tracks)
      if (track.channel.kind === "node" && track.channel.path === "translation")
        nodes.add(track.channel.node);
  return nodes;
}
