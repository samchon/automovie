import { TRUE_PEAK_L1_BOUND } from "./TRUE_PEAK_L1_BOUND";
import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";
import { truePeakBetween } from "./truePeakBetween";

/**
 * Write each frame's peak over all channels, the sample and the interpolants
 * toward the next frame, into `peaks`, and return the largest.
 *
 * The interpolator window of frame `n` is frames `n − 11` to `n + 12`; near
 * either end of the master the window is copied with zeros outside it.
 *
 * When `skipBelow` is supplied, any 32-frame interior block whose 24-frame
 * halo amplitude bound `blockMax * L1 <= min(skipBelow, largest)` cannot
 * exceed `skipBelow` or the global peak, so its exact 24-tap FIR is skipped
 * and its entries are written as `0` (preserving `min(1, skipBelow / peak) = 1`
 * and the exact global maximum).
 */
export function measureTruePeakFrames(
  pcm: Float32Array,
  peaks: Float32Array,
  skipBelow?: number,
  channels: number = 2,
): number {
  const frames: number = peaks.length;
  const edge: Float64Array = new Float64Array(TRUE_PEAK_TAP_COUNT);
  const halfLead: number = TRUE_PEAK_TAP_COUNT / 2 - 1;
  const interiorStart: number = Math.min(frames, halfLead);
  const interiorEnd: number = Math.max(
    interiorStart,
    frames - (TRUE_PEAK_TAP_COUNT - halfLead) + 1,
  );
  let largest: number = 0;
  /** The peak of a frame whose window reaches past an end of the master. */
  function edgePeak(frame: number): number {
    let peak: number = 0;
    for (let channel: number = 0; channel < channels; ++channel)
      peak = Math.max(
        peak,
        Math.abs(pcm[frame * channels + channel]!),
        readPaddedTruePeakWindow(pcm, frame - halfLead, channel, edge, channels),
      );
    return peak;
  }
  if (skipBelow !== undefined) {
    // Phase 0 is the sample itself, so the sample maximum is a valid lower
    // bound on the global true peak before running any polyphase FIR.
    for (let i: number = 0; i < pcm.length; ++i) {
      const mag: number = Math.abs(pcm[i]!);
      if (mag > largest) largest = mag;
    }
    if (largest === 0) {
      peaks.fill(0);
      return 0;
    }
  }
  for (let frame: number = 0; frame < interiorStart; ++frame) {
    const peak: number = edgePeak(frame);
    peaks[frame] = peak;
    if (peak > largest) largest = peak;
  }

  const blockSize: number = 32;
  const tailTaps: number = TRUE_PEAK_TAP_COUNT - halfLead;
  for (
    let blockStart: number = interiorStart;
    blockStart < interiorEnd;
    blockStart += blockSize
  ) {
    const blockEnd: number = Math.min(interiorEnd, blockStart + blockSize);
    const scanStart: number = (blockStart - halfLead) * channels;
    const scanEnd: number = (blockEnd - 1 + tailTaps) * channels;
    let blockMax: number = 0;
    for (let i: number = scanStart; i < scanEnd; ++i) {
      const mag: number = Math.abs(pcm[i]!);
      if (mag > blockMax) blockMax = mag;
    }
    if (blockMax === 0) {
      for (let frame: number = blockStart; frame < blockEnd; ++frame)
        peaks[frame] = 0;
      continue;
    }
    if (skipBelow !== undefined) {
      const bound: number = skipBelow < largest ? skipBelow : largest;
      if (blockMax * TRUE_PEAK_L1_BOUND <= bound) {
        for (let frame: number = blockStart; frame < blockEnd; ++frame)
          peaks[frame] = 0;
        continue;
      }
    }
    for (let frame: number = blockStart; frame < blockEnd; ++frame) {
      let peak: number = 0;
      for (let channel: number = 0; channel < channels; ++channel)
        peak = Math.max(
          peak,
          Math.abs(pcm[frame * channels + channel]!),
          truePeakBetween(pcm, (frame - halfLead) * channels + channel, channels),
        );
      peaks[frame] = peak;
      if (peak > largest) largest = peak;
    }
  }

  for (let frame: number = interiorEnd; frame < frames; ++frame) {
    const peak: number = edgePeak(frame);
    peaks[frame] = peak;
    if (peak > largest) largest = peak;
  }
  return largest;
}
