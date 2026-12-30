import type { IAutoMovieTrack } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipLink } from "./IClipLink";
import { indexClipTracks } from "./indexClipTracks";

/** Number the links of the recording and give each its tracks. */
export function prepareClipLinks(
  { clip, links, map }: AutoMovieKinematicsClipFitting.IProps,
  lookup = indexClipTracks(clip),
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
  return links.map(({ id, parent, rest, compare }, index) => {
    const track = (
      path: "translation" | "rotation" | "scale",
    ): IAutoMovieTrack | null =>
      lookup(id, path) ?? null;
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

/** Pack only the mapped source trees. Keep the full list for omission findings. */
export function usedClipLinks(links: readonly IClipLink[]): readonly IClipLink[] {
  if (links.every(({ used }) => used)) return links;
  const packed: IClipLink[] = [];
  const indices = new Int32Array(links.length);
  for (const [index, link] of links.entries()) {
    if (!link.used) continue;
    // The source map was closed over parents in recording order above.
    const parent = link.parent < 0 ? -1 : indices[link.parent]!;
    indices[index] = packed.length;
    packed.push(parent === link.parent ? link : { ...link, parent });
  }
  return packed;
}
