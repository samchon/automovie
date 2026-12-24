import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieClipFitReport,
  IAutoMovieClipMap,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipLink } from "./IClipLink";
import { findClipLink } from "./findClipLink";

/**
 * The tracks whose change the statements do not carry, with the greatest one.
 *
 * A change is counted from what stands instead: the place, attitude and size at rest,
 * and for other numbers the first key. A track that never leaves it loses nothing and is
 * not listed.
 */
export function listClipOmissions(
  { clip, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
): readonly IAutoMovieClipFitReport.IOmitted[] {
  // Links whose place is read: the carrier, what bears a touch, a slide, and what carries them.
  const placed: Set<number> = new Set();
  for (
    const id of
    [map.carrier ?? links[0]!.id, ...map.slides.map(({ from }) => from), ...map.contacts.map((
    { support },
  ) => support.link)]
  )
    for (
      let link: number = findClipLink(links, id);
      link >= 0;
      link = links[link]!.parent
    )
      placed.add(link);

  return clip.tracks.flatMap((track) => {
    const { channel } = track;
    if (channel.kind === "pointer")
      return list(channel.pointer, "value", "unmapped", spread(track, []));
    const { node, path } = channel;
    const index: number = findClipLink(links, node);
    const link: IClipLink | undefined = links[index];
    const channels: readonly IAutoMovieClipMap.IChannel[] = map.channels.filter((
      one,
    ) => one.node === node && one.path === path);
    if (path === "weights" || !link)
      return list(node, path, "unmapped", spread(track, channels.map((
      { component },
    ) => component)));
    if (channels.length) return [];
    if (path === "rotation")
      return link.used ? [] : list(node, path, "unmapped", Math.max(...keys(track, 4).map((
        [x, y, z, w],
      ) =>
        M.degrees(Q.angle(Q.normalize({ x: x!, y: y!, z: z!, w: w! }), Q.normalize(link.rest.rotation))))));
    if (path === "translation" && placed.has(index)) return [];
    const rest = path === "translation" ? link.rest.translation : link.rest.scale;
    return list(node, path, !link.used ? "unmapped" : path === "translation" ? "slide" : "scale",
      Math.max(...keys(track, 3).map(([x, y, z]) => M.hypot(x! - rest.x, y! - rest.y, z! - rest.z))));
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

/** The value of each key, without its tangents. */
function keys(
  { times, values, interpolation }: IAutoMovieTrack,
  width: number,
): readonly (readonly number[])[] {
  const parts: number = interpolation === "cubicspline" ? 3 : 1;
  return times.map((_, key) => {
    const first: number = width * (parts * key + (parts === 3 ? 1 : 0));
    return values.slice(first, first + width);
  });
}

/** Greatest change of a number from its first key, without the ones that are used. */
function spread(track: IAutoMovieTrack, used: readonly number[]): number {
  const width: number = track.values.length /
    track.times.length /
    (track.interpolation === "cubicspline" ? 3 : 1);
  const rows: readonly (readonly number[])[] = keys(track, width);
  return Math.max(
    ...rows.map((row) => Math.max(0, ...row.map((value, index) => (used.includes(index) ? 0 : Math.abs(value - rows[0]![index]!))))),
  );
}
