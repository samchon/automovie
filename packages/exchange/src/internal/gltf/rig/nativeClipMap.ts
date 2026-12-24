import type {
  IAutoMovieClip,
  IAutoMovieClipMap,
  IAutoMovieMotionImport,
} from "@automovie/interface";

/**
 * Map a take to the rig of the model with which it came, whose links and joints have the
 * names of the nodes.
 *
 * The root of that rig goes with the first topmost node. A node below it that moves
 * against its parent slides there.
 */
export function nativeClipMap(
  clip: IAutoMovieClip,
  links: readonly IAutoMovieMotionImport.ILink[],
): IAutoMovieClipMap {
  const moved: ReadonlySet<string> = new Set(clip.tracks.flatMap((
    { channel },
  ): readonly string[] =>
    (channel.kind === "node" && channel.path === "translation" ? [channel.node] : [])));
  const root: IAutoMovieMotionImport.ILink | undefined = links.find(
    ({ parent }): boolean => parent === null,
  );
  return {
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
