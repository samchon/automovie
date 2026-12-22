import { TRUE_PEAK_HALF_PHASE } from "./TRUE_PEAK_HALF_PHASE";
import { TRUE_PEAK_QUARTER_PHASE } from "./TRUE_PEAK_QUARTER_PHASE";
import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { TRUE_PEAK_THREE_QUARTER_PHASE } from "./TRUE_PEAK_THREE_QUARTER_PHASE";
import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";

const TRUE_PEAK_L1_BOUND: number = ((): number => {
  let qSum: number = 0;
  let hSum: number = 0;
  let tSum: number = 0;
  for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
    qSum += Math.abs(TRUE_PEAK_QUARTER_PHASE[tap]!);
    hSum += Math.abs(TRUE_PEAK_HALF_PHASE[tap]!);
    tSum += Math.abs(TRUE_PEAK_THREE_QUARTER_PHASE[tap]!);
  }
  return Math.max(qSum, hSum, tSum) * (1 + 1e-12);
})();

/**
 * Write each frame's peak over both channels, the sample and the interpolants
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
    const first: number = frame - halfLead;
    const samplePeak: number = Math.max(
      Math.abs(pcm[frame * 2]!),
      Math.abs(pcm[frame * 2 + 1]!),
    );
    const peak: number = Math.max(
      samplePeak,
      readPaddedTruePeakWindow(pcm, first, 0, edge),
      readPaddedTruePeakWindow(pcm, first, 1, edge),
    );
    peaks[frame] = peak;
    if (peak > largest) largest = peak;
  }

  // Interior frames read both interleaved stereo channels in one pass over the
  // 24-frame window, keeping the exact tap order of truePeakBetween.
  const q: Float64Array = TRUE_PEAK_QUARTER_PHASE;
  const h: Float64Array = TRUE_PEAK_HALF_PHASE;
  const t: Float64Array = TRUE_PEAK_THREE_QUARTER_PHASE;
  const blockSize: number = 32;
  const tailTaps: number = TRUE_PEAK_TAP_COUNT - halfLead;
  for (
    let blockStart: number = interiorStart;
    blockStart < interiorEnd;
    blockStart += blockSize
  ) {
    const blockEnd: number = Math.min(interiorEnd, blockStart + blockSize);
    const scanStart: number = (blockStart - halfLead) * 2;
    const scanEnd: number = (blockEnd - 1 + tailTaps) * 2;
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
      let idx: number = (frame - halfLead) * 2;
      let q0: number = 0;
      let h0: number = 0;
      let t0: number = 0;
      let q1: number = 0;
      let h1: number = 0;
      let t1: number = 0;
      for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
        const x0: number = pcm[idx]!;
        const x1: number = pcm[idx + 1]!;
        idx += 2;
        const qt: number = q[tap]!;
        const ht: number = h[tap]!;
        const tt: number = t[tap]!;
        q0 += x0 * qt;
        h0 += x0 * ht;
        t0 += x0 * tt;
        q1 += x1 * qt;
        h1 += x1 * ht;
        t1 += x1 * tt;
      }
      const s0: number = Math.abs(pcm[frame * 2]!);
      const s1: number = Math.abs(pcm[frame * 2 + 1]!);
      const p0: number = Math.max(Math.abs(q0), Math.abs(h0), Math.abs(t0));
      const p1: number = Math.max(Math.abs(q1), Math.abs(h1), Math.abs(t1));
      const peak: number = Math.max(s0, s1, p0, p1);
      peaks[frame] = peak;
      if (peak > largest) largest = peak;
    }
  }

  for (let frame: number = interiorEnd; frame < frames; ++frame) {
    const first: number = frame - halfLead;
    const samplePeak: number = Math.max(
      Math.abs(pcm[frame * 2]!),
      Math.abs(pcm[frame * 2 + 1]!),
    );
    const peak: number = Math.max(
      samplePeak,
      readPaddedTruePeakWindow(pcm, first, 0, edge),
      readPaddedTruePeakWindow(pcm, first, 1, edge),
    );
    peaks[frame] = peak;
    if (peak > largest) largest = peak;
  }
  return largest;
}
