import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";

/**
 * The weights that fold a source to mono without a choice of the caller: one channel
 * as it is, or the mean of the front left and right. Any other layout has no fold that
 * its header decides, so the result is null.
 */
export function chooseMonoMatrix(
  format: Pick<AutoMovieIngestAudio.IWaveFormat, "channels" | "speakers">,
): readonly [readonly number[]] | null {
  if (format.channels === 1) return [[1]];
  return format.channels === 2 &&
    format.speakers[0] === "front-left" &&
    format.speakers[1] === "front-right"
    ? [[0.5, 0.5]]
    : null;
}
