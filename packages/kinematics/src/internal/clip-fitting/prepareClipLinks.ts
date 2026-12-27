import type { IAutoMovieTrack } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipLink } from "./IClipLink";

/** Number the links of the recording and give each its tracks. */
export function prepareClipLinks(
  { clip, links, map }: AutoMovieKinematicsClipFitting.IProps,
): readonly IClipLink[] {
  const numbers: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, index) => [id, index]),
  );
  const used: Set<number> = new Set();
  const use = (id: string | null): void => {
    let link: number = id === null ? -1 : numbers.get(id)!;
    while (link >= 0 && !used.has(link)) {
      used.add(link);
      const parent: string | null = links[link]!.parent;
      link = parent === null ? -1 : numbers.get(parent)!;
    }
  };
  use(map.carrier ?? links[0]!.id);
  for (const { from } of map.pairs) use(from);
  for (const { from } of map.chains) use(from[1]);
  for (const { from } of map.slides) use(from);
  for (const { carrier, tip } of map.ends)
    for (const id of [carrier, tip.link]) use(id);
  for (const { carrier, point, support } of map.contacts)
    for (
    const id of
    [carrier, point.link, support.link]
  )
    use(id);
  const byNode: Map<string, Map<string, IAutoMovieTrack>> = new Map();
  for (const track of clip.tracks) {
    const { channel } = track;
    if (channel.kind !== "node") continue;
    const paths = byNode.get(channel.node) ??
      new Map<string, IAutoMovieTrack>();
    if (!paths.has(channel.path)) paths.set(channel.path, track);
    byNode.set(channel.node, paths);
  }
  return links.map(({ id, parent, rest, compare }, index) => {
    const track = (
      path: "translation" | "rotation" | "scale",
    ): IAutoMovieTrack | null =>
      byNode.get(id)?.get(path) ?? null;
    return {
      id, rest,
      parent: parent === null ? -1 : numbers.get(parent)!,
      used: used.has(index),
      compare: compare ?? rest.rotation,
      translation: track("translation"),
      rotation: track("rotation"),
      scale: track("scale"),
    };
  });
}
