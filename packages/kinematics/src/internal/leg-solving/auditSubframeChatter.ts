import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Measure subframe interpolation drift between discrete keyframes and a continuous evaluator.
 *
 * On each interval `[seconds[k], seconds[k + 1]]`, evaluates `substeps` interior points
 * `u = m / (substeps + 1)` and measures the Euclidean deviation between the continuous curve
 * and the linear chord connecting its frame endpoints. Detects cubic overshoot or mid-frame
 * floor penetration that keyframe-only sampling can miss.
 */
export function measureSubframeDrift(
  props: measureSubframeDrift.IProps,
): measureSubframeDrift.IResult {
  const { seconds, evaluate, substeps = 3 } = props;
  const frameCount: number = seconds.length;
  if (frameCount < 2 || substeps <= 0) {
    return {
      maxDrift: 0,
      rmsDrift: 0,
      worstSecond: frameCount > 0 ? seconds[0]! : 0,
      evaluatedSubframes: 0,
    };
  }

  let prev: readonly number[] | Float64Array = evaluate(seconds[0]!);
  let maxDrift: number = 0;
  let worstSecond: number = seconds[0]!;
  let sumSq: number = 0;
  let evaluatedSubframes: number = 0;
  const invParts: number = 1 / (substeps + 1);

  for (let k: number = 0; k < frameCount - 1; ++k) {
    const t0: number = seconds[k]!;
    const t1: number = seconds[k + 1]!;
    const next: readonly number[] | Float64Array = evaluate(t1);
    const dim: number = prev.length;
    const span: number = t1 - t0;

    for (let m: number = 1; m <= substeps; ++m) {
      const u: number = m * invParts;
      const oneMinusU: number = 1 - u;
      const t: number = t0 + u * span;
      const actual: readonly number[] | Float64Array = evaluate(t);
      let sq: number = 0;
      for (let d: number = 0; d < dim; ++d) {
        const linear: number = oneMinusU * prev[d]! + u * next[d]!;
        const diff: number = actual[d]! - linear;
        sq += diff * diff;
      }
      const dist: number = Math.sqrt(sq);
      if (dist > maxDrift) {
        maxDrift = dist;
        worstSecond = t;
      }
      sumSq += sq;
      ++evaluatedSubframes;
    }
    prev = next;
  }

  return {
    maxDrift,
    rmsDrift: evaluatedSubframes > 0 ? Math.sqrt(sumSq / evaluatedSubframes) : 0,
    worstSecond,
    evaluatedSubframes,
  };
}

export namespace measureSubframeDrift {
  /** Inputs for subframe interpolation drift measurement. */
  export interface IProps {
    /** Monotonically rising keyframe timestamps, in seconds. */
    readonly seconds: Float64Array | readonly number[];

    /** Continuous curve evaluator returning a coordinate vector at `second`. */
    readonly evaluate: (second: number) => Float64Array | readonly number[];

    /** Number of interior subframes tested per keyframe interval. Defaults to `3` (quarters). */
    readonly substeps?: number;
  }

  /** Subframe deviation summary. */
  export interface IResult {
    /** Maximum Euclidean deviation from linear chord across all tested subframes. */
    readonly maxDrift: number;

    /** Root-mean-square Euclidean deviation across all tested subframes. */
    readonly rmsDrift: number;

    /** Timestamp at which `maxDrift` occurred. */
    readonly worstSecond: number;

    /** Total number of interior subframes evaluated (`(seconds.length - 1) * substeps`). */
    readonly evaluatedSubframes: number;
  }
}

/**
 * Audit high-frequency chatter (default 6–8 Hz) in a uniformly sampled scalar signal using
 * 3rd finite-difference jerk and exact `sinc^-3(pi * f * dt)` transfer-function compensation.
 *
 * For a continuous sinusoid at frequency `f`, the discrete 3rd difference attenuates amplitude by
 * `sinc^3(pi * f * dt)` (a 35% amplitude loss at 7 Hz / 24 fps). Evaluating only the in-band
 * frequencies with Goertzel's recurrence computes the compensated bandpass jerk power and peak
 * amplitude in `O(K * N)` work (where `K` is the number of in-band bins) with zero host `Math.*`
 * transcendental calls.
 */
export function auditBandpassJerk(
  props: auditBandpassJerk.IProps,
): auditBandpassJerk.IResult {
  const {
    samples,
    sampleRate,
    minHz = 6,
    maxHz = 8,
    window = "hann",
  } = props;

  const sampleCount: number = samples.length;
  const jerkCount: number = sampleCount - 3;
  if (jerkCount <= 0 || sampleRate <= 0 || maxHz < minHz) {
    return {
      correctedBandRms: 0,
      uncorrectedBandRms: 0,
      correctedPeakAmplitude: 0,
      uncorrectedPeakAmplitude: 0,
      peakHz: 0,
      totalRms: 0,
      binCount: 0,
      goertzelOperations: 0,
    };
  }

  // Compute 3rd finite difference j[n] = (x[n+3] - 3*x[n+2] + 3*x[n+1] - x[n]) * fs^3.
  const fsCubed: number = sampleRate * sampleRate * sampleRate;
  const jerk: Float64Array = new Float64Array(jerkCount);
  let totalSq: number = 0;
  for (let n: number = 0; n < jerkCount; ++n) {
    const val: number = (samples[n + 3]! - 3 * samples[n + 2]! + 3 * samples[n + 1]! - samples[n]!) * fsCubed;
    jerk[n] = val;
    totalSq += val * val;
  }
  const totalRms: number = Math.sqrt(totalSq / jerkCount);

  // Build analysis window once and compute coherent gain (for sinusoidal peak amplitude)
  // and window power sum (for Parseval RMS energy).
  const windowed: Float64Array = new Float64Array(jerkCount);
  let windowSum: number = 0;
  let windowSqSum: number = 0;
  const twoPi: number = 2 * Math.PI;
  if (window === "hann" && jerkCount > 1) {
    const invDenom: number = twoPi / (jerkCount - 1);
    for (let n: number = 0; n < jerkCount; ++n) {
      const w: number = 0.5 * (1 - AutoMovieGeometryMath.cos(n * invDenom));
      windowed[n] = jerk[n]! * w;
      windowSum += w;
      windowSqSum += w * w;
    }
  } else {
    for (let n: number = 0; n < jerkCount; ++n) {
      windowed[n] = jerk[n]!;
    }
    windowSum = jerkCount;
    windowSqSum = jerkCount;
  }

  // Select DFT bin indices strictly below Nyquist that fall inside [minHz, maxHz].
  const nyquist: number = 0.5 * sampleRate;
  const clampedMaxHz: number = maxHz < nyquist ? maxHz : nyquist - 1e-6;
  const binWidth: number = sampleRate / jerkCount;
  const kStart: number = Math.max(1, Math.ceil(minHz / binWidth));
  const kEnd: number = Math.min(Math.floor((jerkCount - 1) / 2), Math.floor(clampedMaxHz / binWidth));

  let correctedBandPower: number = 0;
  let uncorrectedBandPower: number = 0;
  let correctedPeakAmplitude: number = 0;
  let uncorrectedPeakAmplitude: number = 0;
  let peakHz: number = 0;
  let binCount: number = 0;
  let goertzelOperations: number = 0;

  // Evaluate only in-band bins via exact Goertzel recurrence.
  const ampScale: number = windowSum > 0 ? 2 / windowSum : 0;
  const powerScale: number = windowSqSum > 0 ? 2 / (jerkCount * windowSqSum) : 0;

  for (let k: number = kStart; k <= kEnd; ++k) {
    const freqHz: number = k * binWidth;
    if (freqHz < minHz - 1e-12 || freqHz > maxHz + 1e-12) continue;

    const omega: number = (twoPi * k) / jerkCount;
    const cosW: number = AutoMovieGeometryMath.cos(omega);
    const sinW: number = AutoMovieGeometryMath.sin(omega);
    const coeff: number = 2 * cosW;

    let sPrev: number = 0;
    let sPrev2: number = 0;
    for (let n: number = 0; n < jerkCount; ++n) {
      const s: number = windowed[n]! + coeff * sPrev - sPrev2;
      sPrev2 = sPrev;
      sPrev = s;
      ++goertzelOperations;
    }
    const real: number = sPrev - sPrev2 * cosW;
    const imag: number = sPrev2 * sinW;
    const magSq: number = real * real + imag * imag;
    const mag: number = Math.sqrt(magSq);

    // Exact inverse discrete 3rd-difference attenuation: (pi * f / fs) / sin(pi * f / fs), cubed.
    const halfArg: number = (Math.PI * freqHz) / sampleRate;
    const sinHalf: number = AutoMovieGeometryMath.sin(halfArg);
    const invSinc: number = sinHalf > 0 ? halfArg / sinHalf : 1;
    const gainCorrection: number = invSinc * invSinc * invSinc;

    const rawAmp: number = mag * ampScale;
    const corrAmp: number = rawAmp * gainCorrection;
    const rawBinPower: number = magSq * powerScale;
    const corrBinPower: number = rawBinPower * gainCorrection * gainCorrection;

    uncorrectedBandPower += rawBinPower;
    correctedBandPower += corrBinPower;
    if (corrAmp > correctedPeakAmplitude) {
      correctedPeakAmplitude = corrAmp;
      uncorrectedPeakAmplitude = rawAmp;
      peakHz = freqHz;
    }
    ++binCount;
  }

  return {
    correctedBandRms: Math.sqrt(correctedBandPower),
    uncorrectedBandRms: Math.sqrt(uncorrectedBandPower),
    correctedPeakAmplitude,
    uncorrectedPeakAmplitude,
    peakHz,
    totalRms,
    binCount,
    goertzelOperations,
  };
}

export namespace auditBandpassJerk {
  /** Inputs for `sinc`-corrected bandpass jerk chatter auditing. */
  export interface IProps {
    /** Uniformly sampled scalar trajectory (e.g. joint angle or position coordinate). */
    readonly samples: Float64Array | readonly number[];

    /** Sampling frequency in Hz (e.g. `24`, `30`, `60`). */
    readonly sampleRate: number;

    /** Lower frequency bound of chatter band in Hz. Defaults to `6`. */
    readonly minHz?: number;

    /** Upper frequency bound of chatter band in Hz. Defaults to `8`. */
    readonly maxHz?: number;

    /** Analysis window (`"hann"` or `"rectangular"`). Defaults to `"hann"`. */
    readonly window?: "hann" | "rectangular";
  }

  /** Bandpass jerk power and peak amplitude metrics before and after `sinc^-3` compensation. */
  export interface IResult {
    /** `sinc`-compensated in-band jerk RMS (units/s³). */
    readonly correctedBandRms: number;

    /** Uncompensated discrete 3rd-difference in-band jerk RMS (units/s³). */
    readonly uncorrectedBandRms: number;

    /** `sinc`-compensated peak sinusoidal jerk amplitude inside `[minHz, maxHz]` (units/s³). */
    readonly correctedPeakAmplitude: number;

    /** Uncompensated peak sinusoidal jerk amplitude inside `[minHz, maxHz]` (units/s³). */
    readonly uncorrectedPeakAmplitude: number;

    /** Frequency (Hz) of the strongest in-band bin, or `0` if no bin fell in band. */
    readonly peakHz: number;

    /** Total discrete 3rd-difference jerk RMS across all frequencies (units/s³). */
    readonly totalRms: number;

    /** Number of DFT bins evaluated inside `[minHz, maxHz]`. */
    readonly binCount: number;

    /** Exact count of inner Goertzel recurrence steps (`binCount * (samples.length - 3)`). */
    readonly goertzelOperations: number;
  }
}
