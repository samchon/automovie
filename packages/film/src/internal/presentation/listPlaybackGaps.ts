import type { IAutoMoviePlayback } from "@automovie/interface";

import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";

/** List the steps of a playback that are longer than two frames of its film. */
export function listPlaybackGaps(
  frames: readonly Pick<IAutoMoviePlayback.IFrame, "mediaTime">[],
  frameRate: number,
): AutoMovieFilmPresentation.IGap[] {
  const gaps: AutoMovieFilmPresentation.IGap[] = [];
  for (let k: number = 1; k < frames.length; k++) {
    const from: number = frames[k - 1]!.mediaTime;
    const to: number = frames[k]!.mediaTime;
    const steps: number = Math.round((to - from) * frameRate);
    if (steps > 2) gaps.push({ from, to, frames: steps - 1 });
  }
  return gaps;
}
