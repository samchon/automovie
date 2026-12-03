import { AutoMovieEngineMath } from "@automovie/engine";

/*
 * Convert mono samples from one rate to another by band-limited interpolation
 * (Smith and Gossett, "A flexible sampling-rate conversion method", ICASSP
 * 1984).
 *
 * Output sample `i` sits at input position `t = i × from / to` and is the sum
 * of the input samples within `ZERO_CROSSINGS` zero crossings of a
 * windowed-sinc low-pass centred on `t`. The low-pass cuts at `ROLLOFF` of the
 * lower of the two Nyquist frequencies, so upsampling leaves no spectral images
 * and downsampling folds no content back below the new Nyquist frequency. The
 * kernel is read from one fixed table by linear interpolation between its
 * entries, so equal inputs give equal samples on every platform. Samples before
 * the first and after the last input sample are zero. The output holds
 * `round(source.length × to / from)` samples, which may be zero for a short
 * source and a low target rate.
 * Parameter source: Mono input samples at `from` samples per second; only read.
 * Parameter from: Input rate, a positive safe integer.
 * Parameter to: Output rate, a positive safe integer.
 * Returns: New mono samples at `to` samples per second, rounded to Float32.
 */
export function resampleProductionAudio(
  source: Float32Array,
  from: number,
  to: number,
): Float32Array {
  const length: number = Math.round((source.length * to) / from);
  const output: Float32Array = new Float32Array(length);

  // The kernel's argument is in units of the low-pass's zero-crossing spacing.
  // Downsampling stretches that spacing over more input samples and scales the
  // kernel down by the same factor, so its DC gain stays one at either rate.
  const scale: number = Math.min(1, to / from) * ROLLOFF;
  const reach: number = Math.ceil(ZERO_CROSSINGS / scale);
  if (
    to === 2 * from &&
    source.length > 2 * reach &&
    Number.isSafeInteger((length - 1) * from)
  ) {
    // At twice the rate, safe integer numerators give exact integer and
    // half-integer positions. Subtracting a nearby input index preserves those
    // same offsets, so every output at a phase can share its weights.
    const phases: readonly [IResamplePhase, IResamplePhase] = [
      preparePhase(0, reach, scale),
      preparePhase(0.5, reach, scale),
    ];
    for (let index: number = 0; index < length; ++index) {
      const phase: IResamplePhase = phases[index % 2]!;
      const first: number = Math.floor(index / 2) + phase.first;
      const end: number = Math.min(source.length, first + phase.weights.length);
      let sum: number = 0;
      for (let input: number = Math.max(0, first); input < end; ++input)
        sum += source[input]! * phase.weights[input - first]!;
      output[index] = sum * scale;
    }
    return output;
  }

  for (let index: number = 0; index < length; ++index) {
    const position: number = (index * from) / to;
    const centre: number = Math.floor(position);
    let sum: number = 0;
    for (
      let input: number = Math.max(0, centre - reach);
      input <= Math.min(source.length - 1, centre + reach);
      ++input
    ) {
      const distance: number = Math.abs(position - input) * scale;
      if (distance >= ZERO_CROSSINGS) continue;
      sum += source[input]! * kernelWeight(distance);
    }
    output[index] = sum * scale;
  }
  return output;
}

/** Contiguous taps inside the filter support, in input sample order. */
interface IResamplePhase {
  first: number;
  weights: number[];
}

/** Sample the same kernel at one exact fractional input position. */
function preparePhase(
  phase: number,
  reach: number,
  scale: number,
): IResamplePhase {
  const weights: number[] = [];
  let first: number = -reach;
  for (let offset: number = -reach; offset <= reach; ++offset) {
    const distance: number = Math.abs(phase - offset) * scale;
    if (distance >= ZERO_CROSSINGS) continue;
    if (weights.length === 0) first = offset;
    weights.push(kernelWeight(distance));
  }
  return { first, weights };
}

/** Linearly interpolate the fixed sinc table inside its support. */
function kernelWeight(distance: number): number {
  const at: number = distance * TABLE_DENSITY;
  const entry: number = Math.floor(at);
  return KERNEL[entry]! + (at - entry) * (KERNEL[entry + 1]! - KERNEL[entry]!);
}

/*
 * Zero crossings of the sinc on each side of the centre. With `ROLLOFF` and the
 * Kaiser window below, the filter spans `2 × 32 / 0.9 ≈ 71` input samples when
 * upsampling, which gives a transition band of about 0.44 rad per input sample
 * by Kaiser's design formula `Δω = (A − 8) / (2.285 M)` (Oppenheim and Schafer,
 * Discrete-Time Signal Processing, 3rd ed., §7.6): 1.7 kHz at a 24 kHz source.
 */
const ZERO_CROSSINGS: number = 32;

/*
 * Cutoff as a fraction of the lower Nyquist frequency. At 0.9 the transition
 * band of a 24 kHz source runs from about 9.95 to 11.65 kHz, so speech up to 10
 * kHz passes and the first image of any passband tone lies in the stopband.
 */
const ROLLOFF: number = 0.9;

/*
 * Kaiser window stopband attenuation in dB, the design target `A`.
 */
const STOPBAND_DB: number = 80;

/*
 * Kernel table entries per zero crossing; Smith and Gossett interpolate
 * linearly between them.
 */
const TABLE_DENSITY: number = 512;

/*
 * The windowed sinc `sinc(u) × I0(β √(1 − (u/Z)²)) / I0(β)` at `u = i /
 * TABLE_DENSITY`, for `u` from 0 to `ZERO_CROSSINGS`, followed by one zero so
 * the last interpolation step ends at the window's edge. `β = 0.1102 (A − 8.7)`
 * is Kaiser's shape for an attenuation `A` above 50 dB (Oppenheim and Schafer,
 * §7.6.1).
 */
const KERNEL: Float64Array = ((): Float64Array => {
  const beta: number = 0.1102 * (STOPBAND_DB - 8.7);
  const entries: number = ZERO_CROSSINGS * TABLE_DENSITY;
  const table: Float64Array = new Float64Array(entries + 2);
  const norm: number = AutoMovieEngineMath.kaiserBesselI0(beta);
  for (let index: number = 0; index <= entries; ++index) {
    const u: number = index / TABLE_DENSITY;
    const sinc: number = u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u);
    const ratio: number = u / ZERO_CROSSINGS;
    table[index] =
      (sinc *
        AutoMovieEngineMath.kaiserBesselI0(
          beta * Math.sqrt(Math.max(0, 1 - ratio * ratio)),
        )) /
      norm;
  }
  return table;
})();
