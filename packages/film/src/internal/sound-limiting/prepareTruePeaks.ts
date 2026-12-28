import type { ITruePeaks } from "./ITruePeaks";
import { prepareTruePeakBlocks } from "./prepareTruePeakBlocks";

/**
 * Prepare the true peaks of a mix that is mastered at several gains.
 *
 * The interpolation is linear, so a peak of the mix at any gain is that gain times its peak here.
 * Each block is measured at most once, when it can first hold a peak that somebody asks for.
 *
 * @param pcm Samples that stay as they are while the peaks are read.
 */
export function prepareTruePeaks(
  pcm: Float32Array,
  channels: number,
): ITruePeaks {
  const peaks: Float32Array = new Float32Array(pcm.length / channels);
  const blocks: ReturnType<typeof prepareTruePeakBlocks> = prepareTruePeakBlocks(
    pcm,
    peaks.length,
    channels,
  );
  let samplePeak: number = 0;
  for (let index: number = 0; index < pcm.length; ++index) {
    const level: number = Math.abs(pcm[index]!);
    if (level > samplePeak) samplePeak = level;
  }
  /** What no peak of a block exceeds, or 0 where they are all written. */
  const bounds: Float64Array = new Float64Array(blocks.count);
  let largest: number = samplePeak;
  for (let block: number = 0; block < blocks.count; ++block) {
    bounds[block] = blocks.bound(block);
    if (bounds[block]! > largest) largest = Math.max(largest, measure(block));
  }
  function measure(block: number): number {
    bounds[block] = 0;
    return blocks.measure(block, peaks);
  }
  return {
    samplePeak,
    largest,
    above: (floor): Float32Array => {
      for (let block: number = 0; block < blocks.count; ++block)
        if (bounds[block]! > floor) measure(block);
      return peaks;
    },
  };
}
