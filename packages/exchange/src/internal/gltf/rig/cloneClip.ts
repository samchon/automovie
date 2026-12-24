import type {
  IAutoMovieClip,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

import { foldHelperTrack } from "./foldHelperTrack";

/**
 * Detaches a clip from the inspection.
 *
 * The tracks of a node listed in `helpers` take those static helpers in, as the
 * node's rest does, so keys and rest stay in one parent space.
 */
export function cloneClip(
  clip: IAutoMovieClip,
  helpers: ReadonlyMap<string, readonly IAutoMovieTransform[]>,
): IAutoMovieClip {
  return {
    ...structuredClone(clip),
    tracks: clip.tracks.map(
      (track: IAutoMovieTrack): IAutoMovieTrack => ({
        ...structuredClone(track),
        ...(track.channel.kind === "node"
          ? {
              values: foldHelperTrack(
                track,
                track.channel.path,
                helpers.get(track.channel.node) ?? [],
              ),
            }
          : {}),
      }),
    ),
  };
}
