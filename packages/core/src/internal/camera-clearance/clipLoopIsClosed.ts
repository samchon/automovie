import { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { sameComponents } from "./sameComponents";

/**
 * Whether every node channel the bound reads returns to its loop seam.
 */
export function clipLoopIsClosed(
  clip: IAutoMovieClip,
  rotationMatters: boolean,
): boolean {
  if (clip.loop !== "repeat") return true;
  return clip.tracks.every((track: IAutoMovieTrack): boolean => {
    if (
      track.channel.kind !== "node" ||
      (track.channel.path === "rotation" && !rotationMatters)
    )
      return true;
    const width: number = track.values.length / track.times.length;
    if (width <= 0) return false;
    const first: number[] = track.values.slice(0, width);
    const last: number[] = track.values.slice(track.values.length - width);
    if (track.channel.path !== "rotation") return sameComponents(first, last);
    return (
      sameComponents(first, last) ||
      sameComponents(
        first,
        last.map((component: number): number => -component),
      )
    );
  });
}
