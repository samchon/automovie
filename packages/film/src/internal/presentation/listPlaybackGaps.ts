import type { IAutoMoviePlayback } from "@automovie/interface";

import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";

/** List the steps of a playback that are longer than two frames of its film. */
export function listPlaybackGaps(
  frames: readonly Pick<IAutoMoviePlayback.IFrame, "mediaTime">[],
  frameRate: number,
): AutoMovieFilmPresentation.IGap[] {
  const gaps: AutoMovieFilmPresentation.IGap[] = [];
  if (!(frameRate > 0 && frameRate < Infinity)) return gaps;
  for (let k: number = 1; k < frames.length; k++) {
    const from: number = frames[k - 1]!.mediaTime;
    const to: number = frames[k]!.mediaTime;
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    const steps: number = Math.round((to - from) * frameRate);
    if (steps > 2) gaps.push({ from, to, frames: steps - 1 });
  }
  return gaps;
}
