import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

/** Group node tracks once, keeping the first declaration of a path. */
export function indexClipTracks(clip: IAutoMovieClip) {
  const byNode = new Map<string, Map<string, IAutoMovieTrack>>();
  for (const track of clip.tracks) {
    const { channel } = track;
    if (channel.kind !== "node") continue;
    const paths = byNode.get(channel.node) ?? new Map<string, IAutoMovieTrack>();
    if (!paths.has(channel.path)) paths.set(channel.path, track);
    byNode.set(channel.node, paths);
  }
  return (node: string, path: string) => byNode.get(node)?.get(path);
}
