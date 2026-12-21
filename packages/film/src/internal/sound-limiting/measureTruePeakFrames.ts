import { TRUE_PEAK_HALF_PHASE } from "./TRUE_PEAK_HALF_PHASE";
import { TRUE_PEAK_QUARTER_PHASE } from "./TRUE_PEAK_QUARTER_PHASE";
import { TRUE_PEAK_TAP_COUNT } from "./TRUE_PEAK_TAP_COUNT";
import { TRUE_PEAK_THREE_QUARTER_PHASE } from "./TRUE_PEAK_THREE_QUARTER_PHASE";
import { readPaddedTruePeakWindow } from "./readPaddedTruePeakWindow";

/**
 * Write each frame's peak over both channels, the sample and the interpolants
 * toward the next frame, into `peaks`, and return the largest.
 *
 * The interpolator window of frame `n` is frames `n − 11` to `n + 12`; near
 * either end of the master the window is copied with zeros outside it.
 */
export function measureTruePeakFrames(
  pcm: Float32Array,
  peaks: Float32Array,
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
  for (let frame: number = interiorStart; frame < interiorEnd; ++frame) {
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
