import type { IAutoMoviePlayback } from "@automovie/interface";

import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";

/**
 * List where a page left out film frames: two frames shown in a row whose film
 * seconds lie more than two frames apart. A step back is a repetition or a
 * seek and leaves nothing out.
 *
 * @param frames The frames in the order they were shown.
 * @param frameRate Frames of the film in a second.
 */
export function listPlaybackGaps(
  frames: readonly IAutoMoviePlayback.IFrame[],
  frameRate: number,
): AutoMovieHostReview.IPlaybackGap[] {
  const gaps: AutoMovieHostReview.IPlaybackGap[] = [];
  for (let k: number = 1; k < frames.length; k++) {
    const from: number = frames[k - 1]!.mediaTime;
    const to: number = frames[k]!.mediaTime;
    const steps: number = Math.round((to - from) * frameRate);
    if (steps > 2) gaps.push({ from, to, frames: steps - 1 });
  }
  return gaps;
}
