import { TRUE_PEAK_L1_BOUND } from "./TRUE_PEAK_L1_BOUND";
import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";
import { truePeakBetween } from "./truePeakBetween";

/**
 * Divide a master into blocks whose frame peaks are bounded cheaply and measured alone.
 *
 * A frame's peak is the largest over all channels of the sample and the interpolants toward the
 * next frame. The interpolator window of frame `n` is frames `n − 11` to `n + 12`. The first and
 * the last block hold the frames whose window reaches past an end, where it is copied with zeros
 * outside the master. Each block between them holds 32 frames.
 */
export function prepareTruePeakBlocks(
  pcm: Float32Array,
  frames: number,
  channels: number,
): {
  /** How many blocks there are, in the order of their frames. */
  readonly count: number;

  /**
   * What no peak of a block exceeds: its largest sample with those of its windows, by the
   * absolute sum of the taps. Zero for silence and infinite at both ends.
   */
  readonly bound: (block: number) => number;

  /** Write the peak of each frame of a block and return the largest. */
  readonly measure: (block: number, peaks: Float32Array) => number;

  /** Write zero as the peak of each frame of a block. */
  readonly clear: (block: number, peaks: Float32Array) => void;
} {
  const edge: Float64Array = new Float64Array(TRUE_PEAK_TAP_COUNT);
  const halfLead: number = TRUE_PEAK_TAP_COUNT / 2 - 1;
  const tailTaps: number = TRUE_PEAK_TAP_COUNT - halfLead;
  const interiorStart: number = Math.min(frames, halfLead);
  const interiorEnd: number = Math.max(interiorStart, frames - tailTaps + 1);
  const count: number = Math.ceil((interiorEnd - interiorStart) / BLOCK) + 2;
  function start(block: number): number {
    return block === 0
      ? 0
      : Math.min(interiorEnd, interiorStart + (block - 1) * BLOCK);
  }
  function end(block: number): number {
    return block === count - 1 ? frames : start(block + 1);
  }
  function atEnd(block: number): boolean {
    return block === 0 || block === count - 1;
  }
  return {
    count,
    bound: (block): number => {
      if (atEnd(block)) return Infinity;
      const last: number = (end(block) - 1 + tailTaps) * channels;
      let largest: number = 0;
      for (let at: number = (start(block) - halfLead) * channels; at < last; ++at) {
        const level: number = Math.abs(pcm[at]!);
        if (level > largest) largest = level;
      }
      return largest * TRUE_PEAK_L1_BOUND;
    },
    measure: (block, peaks): number => {
      const padded: boolean = atEnd(block);
      const until: number = end(block);
      let largest: number = 0;
      for (let frame: number = start(block); frame < until; ++frame) {
        let peak: number = 0;
        for (let channel: number = 0; channel < channels; ++channel)
          peak = Math.max(
            peak,
            Math.abs(pcm[frame * channels + channel]!),
            padded
              ? readPaddedTruePeakWindow(pcm, frame - halfLead, channel, edge, channels)
              : truePeakBetween(pcm, (frame - halfLead) * channels + channel, channels),
          );
        peaks[frame] = peak;
        if (peak > largest) largest = peak;
      }
      return largest;
    },
    clear: (block, peaks): void => void peaks.fill(0, start(block), end(block)),
  };
}

/** Frames of a block. */
const BLOCK: number = 32;
