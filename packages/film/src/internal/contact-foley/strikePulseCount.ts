import type { IAutoMovieEventSound } from "@automovie/interface";

/** Number of samples in one strike pulse at `sampleRate`. */
export function strikePulseCount(
  strike: IAutoMovieEventSound.IStrike | undefined,
  sampleRate: number,
): number {
  return Math.max(1, Math.round((strike?.seconds ?? 0) * sampleRate));
}
