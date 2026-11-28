import type { IAutoMovieLoudnessMeter } from "@automovie/interface";

import { AUTOMOVIE_TRUE_PEAK_PHASES } from "../constants/AUTOMOVIE_TRUE_PEAK_PHASES";
import { truePeakBetween } from "./truePeakBetween";

/*
 * Create a streaming ITU-R BS.1770-5 meter for 48 kHz mono or interleaved
 * stereo PCM.
 *
 * Loudness: each channel passes the two-stage K-weighting filter (BS.1770-5
 * Annex 1, Tables 1 and 2, the 48 kHz coefficients), and its squares accumulate
 * per 100 ms sub-block. A 400 ms gating block is four consecutive sub-blocks,
 * so blocks overlap by 75%. Channel energies sum with unit weights, so a mono
 * signal reads 3.01 LU below the same signal on both channels of a stereo
 * meter. Integrated loudness gates blocks at −70 LUFS absolute and then 10 LU
 * below the loudness of the blocks that passed, and is `−0.691 + 10 log10` of
 * the mean energy of the blocks left. A signal shorter than one 400 ms block is
 * measured as one block over its whole length; samples after the last whole
 * sub-block of a longer signal belong to no block.
 *
 * True peak: every sample and the three values between it and the next from the
 * 4× interpolator `AUTOMOVIE_TRUE_PEAK_PHASES` (BS.1770-5 Annex 2), over every
 * channel; the largest absolute value in dB is the true peak in dBTP. The
 * interpolator reads twelve samples ahead, so `measure` completes the last
 * twelve with zeros past the end on a copy and leaves the meter able to
 * continue.
 * Parameter channels: 1 for mono, 2 for interleaved stereo.
 * Returns: A meter that accepts samples in any chunking.
 */
export function createLoudnessMeter(channels: 1 | 2): IAutoMovieLoudnessMeter {
  return new LoudnessMeter(channels);
}

class LoudnessMeter implements IAutoMovieLoudnessMeter {
  readonly #channels: 1 | 2;
  readonly #filter: Float64Array;
  readonly #history: Float64Array;
  readonly #cursor: Int32Array;
  readonly #subBlocks: number[] = [];
  #subBlockEnergy: number = 0;
  #subBlockFrames: number = 0;
  #totalEnergy: number = 0;
  #frames: number = 0;
  #channel: number = 0;
  #peak: number = 0;

  public constructor(channels: 1 | 2) {
    if (channels !== 1 && channels !== 2)
      throw new Error(
        `A loudness meter measures 1 or 2 channels, not ${String(channels)}.`,
      );
    this.#channels = channels;
    this.#filter = new Float64Array(channels * 8);
    // A doubled ring keeps every interpolator window contiguous.
    this.#history = new Float64Array(channels * TAPS * 2);
    this.#cursor = new Int32Array(channels);
    this.push = this.push.bind(this);
    this.measure = this.measure.bind(this);
  }

  public push(samples: ArrayLike<number>): void {
    for (let index: number = 0; index < samples.length; ++index) {
      const x: number = samples[index]!;
      const weighted: number = weigh(this.#filter, this.#channel, x);
      this.#subBlockEnergy += weighted * weighted;
      this.#totalEnergy += weighted * weighted;
      this.#peak = Math.max(
        this.#peak,
        Math.abs(x),
        advance(this.#history, this.#cursor, this.#channel, x),
      );
      if (++this.#channel < this.#channels) continue;
      this.#channel = 0;
      ++this.#frames;
      if (++this.#subBlockFrames === SUB_BLOCK) {
        this.#subBlocks.push(this.#subBlockEnergy / SUB_BLOCK);
        this.#subBlockEnergy = 0;
        this.#subBlockFrames = 0;
      }
    }
  }

  public measure(): IAutoMovieLoudnessMeter.IMeasurement {
    // Measuring a prefix must leave a partial frame and its ring intact.
    const ring: Float64Array = this.#history.slice();
    const at: Int32Array = this.#cursor.slice();
    let truePeak: number = this.#peak;
    for (let step: number = 0; step < TAPS / 2; ++step)
      for (let c: number = 0; c < this.#channels; ++c)
        truePeak = Math.max(truePeak, advance(ring, at, c, 0));

    const blocks: number[] = [];
    if (this.#frames < SUB_BLOCK * 4) {
      if (this.#frames > 0) blocks.push(this.#totalEnergy / this.#frames);
    } else
      for (let index: number = 0; index + 4 <= this.#subBlocks.length; ++index)
        blocks.push(
          (this.#subBlocks[index]! +
            this.#subBlocks[index + 1]! +
            this.#subBlocks[index + 2]! +
            this.#subBlocks[index + 3]!) /
            4,
        );
    return {
      integratedLufs: gatedLoudness(blocks),
      truePeakDbtp: truePeak === 0 ? null : 20 * Math.log10(truePeak),
      sampleFrames: this.#frames,
    };
  }
}

function advance(
  ring: Float64Array,
  at: Int32Array,
  channel: number,
  sample: number,
): number {
  const base: number = channel * TAPS * 2;
  const write: number = at[channel]!;
  ring[base + write] = sample;
  ring[base + write + TAPS] = sample;
  at[channel] = (write + 1) % TAPS;
  return truePeakBetween(ring, base + at[channel]!, 1);
}

/*
 * Interpolator taps per phase; twelve on each side of the interpolated
 * interval.
 */
const TAPS: number = AUTOMOVIE_TRUE_PEAK_PHASES[0]!.length;

/*
 * 100 ms at 48 kHz: one quarter of a gating block and its hop.
 */
const SUB_BLOCK: number = 4800;

/*
 * BS.1770-5 Table 1: the high-shelf pre-filter at 48 kHz, numerator.
 */
const STAGE1_B: readonly [number, number, number] = [
  1.53512485958697, -2.69169618940638, 1.19839281085285,
];

/*
 * BS.1770-5 Table 1: the high-shelf pre-filter at 48 kHz, denominator.
 */
const STAGE1_A: readonly [number, number, number] = [
  1, -1.69065929318241, 0.73248077421585,
];

/*
 * BS.1770-5 Table 2: the RLB high-pass at 48 kHz, denominator; its numerator is
 * 1, −2, 1.
 */
const STAGE2_A: readonly [number, number, number] = [
  1, -1.99004745483398, 0.99007225036621,
];

/*
 * Run one sample of one channel through both K-weighting stages, in direct form
 * I, updating that channel's state.
 */
function weigh(filter: Float64Array, channel: number, x: number): number {
  const s: number = channel * 8;
  const y1: number =
    STAGE1_B[0] * x +
    STAGE1_B[1] * filter[s]! +
    STAGE1_B[2] * filter[s + 1]! -
    STAGE1_A[1] * filter[s + 2]! -
    STAGE1_A[2] * filter[s + 3]!;
  filter[s + 1] = filter[s]!;
  filter[s] = x;
  filter[s + 3] = filter[s + 2]!;
  filter[s + 2] = y1;
  const y2: number =
    y1 -
    2 * filter[s + 4]! +
    filter[s + 5]! -
    STAGE2_A[1] * filter[s + 6]! -
    STAGE2_A[2] * filter[s + 7]!;
  filter[s + 5] = filter[s + 4]!;
  filter[s + 4] = y1;
  filter[s + 7] = filter[s + 6]!;
  filter[s + 6] = y2;
  return y2;
}

/*
 * BS.1770-5 gating: absolute at −70 LUFS, then relative 10 LU below the
 * loudness of the blocks that passed; null when none passes.
 */
function gatedLoudness(blocks: readonly number[]): number | null {
  function loudness(energy: number): number {
    return energy <= 0 ? -Infinity : -0.691 + 10 * Math.log10(energy);
  }
  function mean(energies: readonly number[]): number {
    return (
      energies.reduce(
        (sum: number, energy: number): number => sum + energy,
        0,
      ) / energies.length
    );
  }
  const absolute: number[] = blocks.filter(
    (energy: number): boolean => loudness(energy) >= -70,
  );
  if (absolute.length === 0) return null;
  const relative: number = loudness(mean(absolute)) - 10;
  return loudness(
    mean(
      absolute.filter(
        (energy: number): boolean => loudness(energy) >= relative,
      ),
    ),
  );
}
