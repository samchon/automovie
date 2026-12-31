import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { prepareTruePeakBlocks } from "./prepareTruePeakBlocks";

/**
 * Write each frame's peak over all channels, the sample and the interpolants
 * toward the next frame, into `peaks`, and return the largest.
 *
 * When `skipBelow` is supplied, a block that `prepareTruePeakBlocks` bounds at or
 * under both `skipBelow` and the largest peak so far keeps the exact 24-tap FIR
 * unasked, and its entries are written as `0` (preserving
 * `min(1, skipBelow / peak) = 1` and the exact global maximum).
 */
export function measureTruePeakFrames(
  pcm: Float32Array,
  peaks: Float32Array,
  skipBelow?: number,
  channels: number = 2,
  work?: IAutoMovieWorkObserver,
): number {
  let release: (() => void) | undefined;
  try {
    const blocks: ReturnType<typeof prepareTruePeakBlocks> = prepareTruePeakBlocks(
      pcm,
      peaks.length,
      channels,
      work && ((bytes): void => {
        release = work.reserve(bytes);
      }),
    );
    let largest: number = 0;
    if (skipBelow !== undefined) {
      // Phase 0 is the sample itself, so the sample maximum is a valid lower
      // bound on the global true peak before running any polyphase FIR.
      work?.debit("operations", pcm.length);
      work?.debit("traversed", pcm.byteLength);
      for (let i: number = 0; i < pcm.length; ++i) {
        const mag: number = Math.abs(pcm[i]!);
        if (mag > largest) largest = mag;
      }
      if (largest === 0) {
        work?.debit("traversed", peaks.byteLength);
        peaks.fill(0);
        return 0;
      }
    }
    for (let block: number = 0; block < blocks.count; ++block) {
      const bound: number = blocks.bound(block, work);
      if (
        bound === 0 ||
        (skipBelow !== undefined && bound <= Math.min(skipBelow, largest))
      )
        blocks.clear(block, peaks, work);
      else largest = Math.max(largest, blocks.measure(block, peaks, work));
    }
    return largest;
  } finally {
    release?.();
  }
}
