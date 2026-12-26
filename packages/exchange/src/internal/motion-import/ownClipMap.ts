import type {
  IAutoMovieClip,
  IAutoMovieClipMap,
  IAutoMovieMotionImport,
} from "@automovie/interface";

/**
 * Map a take to the rig of the model with which it came, whose links and joints have the
 * names of the nodes.
 *
 * The root of that rig goes with the first topmost node that carries children or has a
 * motion track (so a sibling static mesh node does not shadow the skeleton root), falling
 * back to the first topmost node. A node below it that moves against its parent slides
 * there.
 */
export function ownClipMap(
  clip: IAutoMovieClip,
  links: readonly IAutoMovieMotionImport.ILink[],
): IAutoMovieClipMap {
  const moved: ReadonlySet<string> = new Set(clip.tracks.flatMap((
    { channel },
  ): readonly string[] =>
    (channel.kind === "node" && channel.path === "translation" ? [channel.node] : [])));
  const animated: ReadonlySet<string> = new Set(clip.tracks.flatMap((
    { channel },
  ): readonly string[] =>
    (channel.kind === "node" ? [channel.node] : [])));
  const parents: ReadonlySet<string> = new Set(links.flatMap((
    { parent },
  ): readonly string[] => (parent === null ? [] : [parent])));
  const roots: readonly IAutoMovieMotionImport.ILink[] = links.filter(
    ({ parent }): boolean => parent === null,
  );
  const root: IAutoMovieMotionImport.ILink | undefined =
    roots.find(({ id }): boolean => parents.has(id) || animated.has(id)) ??
    roots[0];
  return {
    ...(root !== undefined && root !== links[0] ? { carrier: root.id } : {}),
    place: {
      in: { type: "world" },
      turn: { x: 0, y: 0, z: 0, w: 1 },
      root: {
        position: { ...(root?.rest.translation ?? { x: 0, y: 0, z: 0 }) },
        rotation: { ...(root?.rest.rotation ?? { x: 0, y: 0, z: 0, w: 1 }) },
      },
    },
    pairs: links.map(({ id }): IAutoMovieClipMap.IPair => ({ from: id, to: id, align: "attitude" })),
    chains: [],
    slides: links.flatMap((
      { id, parent },
    ): readonly IAutoMovieClipMap.ISlide[] =>
      (parent !== null && moved.has(id) ? [{ from: id, to: id, scale: 1 }] : [])),
    channels: [], ends: [], contacts: [], scale: 1, pace: 1,
  };
}
