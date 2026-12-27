import type {
  IAutoMovieClip,
  IAutoMovieClipFitReport,
  IAutoMovieClipMap,
} from "@automovie/interface";

import type { IClipLink } from "./IClipLink";
import { measureOmittedTrack } from "./measureOmittedTrack";

/**
 * The tracks whose change the statements do not carry, with the greatest one.
 *
 * A change is counted from what stands instead: the place, attitude and size at rest,
 * and for other numbers the first key. A track that never leaves it loses nothing and is
 * not listed.
 */
export function listClipOmissions(
  { clip, map }: {
    readonly clip: Pick<IAutoMovieClip, "tracks">;
    readonly map: Pick<IAutoMovieClipMap, "channels" | "carrier" | "slides" | "contacts">;
  },
  links: readonly IClipLink[],
  lost?: ReadonlyMap<string, number>,
): readonly IAutoMovieClipFitReport.IOmitted[] {
  // Links whose place is read: the carrier, what bears a touch, a slide, and what carries them.
  const numbers = new Map(links.map(({ id }, index) => [id, index]));
  const mapped: Map<string, Map<string, Set<number>>> = new Map();
  for (const { node, path, component } of map.channels) {
    const paths = mapped.get(node) ?? new Map<string, Set<number>>();
    const components = paths.get(path) ?? new Set<number>();
    components.add(component);
    paths.set(path, components);
    mapped.set(node, paths);
  }
  const none: ReadonlySet<number> = new Set();
  const placed: Set<number> = new Set();
  for (
    const id of
    [map.carrier ?? links[0]!.id, ...map.slides.map(({ from }) => from), ...map.contacts.map((
    { support },
  ) => support.link)]
  )
    for (
      let link: number = id === null ? -1 : (numbers.get(id) ?? -1);
      link >= 0 && !placed.has(link);
      link = links[link]!.parent
    )
      placed.add(link);

  return clip.tracks.flatMap((track) => {
    const { channel } = track;
    if (channel.kind === "pointer")
      return list(channel.pointer, "value", "unmapped", measureOmittedTrack(track, none));
    const { node, path } = channel;
    const index: number = numbers.get(node) ?? -1;
    const link: IClipLink | undefined = links[index];
    const used = mapped.get(node)?.get(path) ?? none;
    if (path === "weights" || !link)
      return list(node, path, "unmapped", measureOmittedTrack(track, used));
    if (path === "rotation") {
      if (link.used) return [];
      const { x, y, z, w } = link.rest.rotation;
      return list(node, path, "unmapped", measureOmittedTrack(track, used, [x, y, z, w]));
    }
    if (path === "translation" && placed.has(index))
      return list(node, path, "slide", lost?.get(node) ?? 0);
    const { x, y, z } = path === "translation" ? link.rest.translation : link.rest.scale;
    return list(node, path, !link.used ? "unmapped" : path === "translation" ? "slide" : "scale",
      measureOmittedTrack(track, used, [x, y, z]));
  });
}

function list(
  node: string,
  path: string,
  reason: IAutoMovieClipFitReport.IOmitted["reason"],
  most: number,
): readonly IAutoMovieClipFitReport.IOmitted[] {
  return most > 0 ? [{ node, path, reason, most }] : [];
}
