import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieTrack,
} from "@automovie/interface";

/**
 * Select the object clips that move a staged prop: those with a node track on
 * the prop other than morph weights.
 *
 * @param prop The staged prop.
 * @param objectMotions The shot's object clips, in their order.
 * @returns The prop's clips in the same order; empty for a static prop.
 */
export function selectPracticalPropClips(
  prop: IAutoMovieCompilePracticalLightMotion["prop"],
  objectMotions: IAutoMovieCompilePracticalLightMotion["objectMotions"],
): IAutoMovieClip[] {
  return (objectMotions ?? []).filter(
    (clip: IAutoMovieClip): boolean =>
      clip.tracks.some(
        (track: IAutoMovieTrack): boolean =>
          track.channel.kind === "node" &&
          track.channel.node === prop.id &&
          track.channel.path !== "weights",
      ),
  );
}
