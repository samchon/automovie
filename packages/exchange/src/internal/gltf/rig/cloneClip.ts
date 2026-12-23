import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
} from "@automovie/interface";

import { turnRotationValues } from "./turnRotationValues";

/**
 * Detach each channel and its keyframe arrays from the inspection.
 *
 * A rotation track of a node listed in `helpers` gains that rotation on its
 * left. The node's rest folds the same static helpers, so keys and rest stay in
 * one parent space.
 */
export function cloneClip(
  clip: IAutoMovieClip,
  helpers: ReadonlyMap<string, IAutoMovieQuaternion>,
): IAutoMovieClip {
  return {
    ...clip,
    tracks: clip.tracks.map((track: IAutoMovieTrack): IAutoMovieTrack => {
      const helper: IAutoMovieQuaternion | undefined =
        track.channel.kind === "node" && track.channel.path === "rotation"
          ? helpers.get(track.channel.node)
          : undefined;
      return {
        ...track,
        channel: { ...track.channel },
        times: [...track.times],
        values:
          helper === undefined
            ? [...track.values]
            : turnRotationValues(
                track.values,
                helper,
                AutoMovieGeometryQuaternion.identity(),
              ),
      };
    }),
  };
}
