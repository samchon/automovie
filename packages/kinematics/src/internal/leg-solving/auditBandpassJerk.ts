import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Audit high-frequency chatter (default 6–8 Hz) in a uniformly sampled continuous segment
 * using 3rd finite-difference jerk and exact `sinc^-3(pi * f * dt)` transfer-function compensation.
 *
 * For a continuous sinusoid at frequency `f`, the discrete 3rd difference attenuates amplitude by
 * `sinc^3(pi * f * dt)` (a 35% amplitude loss at 7 Hz / 24 fps). Long trajectories are partitioned
 * into fixed-duration windows (capped at `maxWindowSeconds`, default 4 s) so the number of in-band
 * DFT bins `K` stays bounded and Goertzel evaluation remains strictly `O(N)` in sample count rather
 * than `O(N^2)`.
 *
 * For multi-block Hann analysis, the block length `L` is enforced to be even (`L = 2H`) so midpoint
 * Hann weights satisfy exact 50% constant overlap-add (`w[n] + w[n + H] === 1`). Each sample is fed
 * into Goertzel once per non-overlapping half-block of length `H`, adjacent half-blocks combine via
 * `X_rect[k] = S_m[k] + (-1)^k S_{m+1}[k]`, and exact midpoint Hann windowing is applied in the
 * frequency domain (`0.5 X[k] - 0.25 e^{+i pi/L} X[k-1] - 0.25 e^{-i pi/L} X[k+1]`), covering every
 * internal Hann boundary at full weight without duplicating Goertzel sample work. Heavily overlapping
 * tail blocks are weighted by Voronoi start spacing so tail samples are never double-counted.
 * Short segments with zero in-band bins return `undecided: true` rather than certifying zero chatter.
 * Callers must split across cuts before passing samples here.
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
    maxWindowSeconds = 4,
  } = props;

  const sampleCount: number = samples.length;
  const jerkCount: number = sampleCount - 3;
  if (jerkCount <= 0 || sampleRate <= 0 || maxHz < minHz || maxWindowSeconds <= 0) {
    return emptyResult(0);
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

  // Cap window length so bin count K stays O(1) for a fixed Hz band and total work stays O(N).
  // For multi-block Hann overlap, enforce an even blockLength L = 2H so midpoint Hann satisfies
  // exact 50% constant overlap-add and half-block Goertzel sums combine via (-1)^k without
  // duplicating sample recurrences.
  let maxBlock: number = Math.max(1, Math.round(maxWindowSeconds * sampleRate));
  const useHalfBlockReuse: boolean = window === "hann" && jerkCount > maxBlock && maxBlock >= 2;
  if (useHalfBlockReuse && (maxBlock & 1) !== 0) {
    maxBlock = maxBlock > 2 ? maxBlock - 1 : 2;
  }
  const blockLength: number = jerkCount <= maxBlock ? jerkCount : maxBlock;
  const nyquist: number = 0.5 * sampleRate;
  const clampedMaxHz: number = maxHz < nyquist ? maxHz : nyquist - 1e-6;
  const binWidth: number = sampleRate / blockLength;
  const kStart: number = Math.max(1, Math.ceil(minHz / binWidth));
  const kEnd: number = Math.min(
    Math.floor((blockLength - 1) / 2),
    Math.floor(clampedMaxHz / binWidth),
  );

  const twoPi: number = 2 * Math.PI;
  const bins: IBin[] = [];
  for (let k: number = kStart; k <= kEnd; ++k) {
    const freqHz: number = k * binWidth;
    if (freqHz < minHz - 1e-12 || freqHz > maxHz + 1e-12) continue;
    const omega: number = (twoPi * k) / blockLength;
    const cosW: number = AutoMovieGeometryMath.cos(omega);
    const sinW: number = AutoMovieGeometryMath.sin(omega);
    const halfArg: number = (Math.PI * freqHz) / sampleRate;
    const sinHalf: number = AutoMovieGeometryMath.sin(halfArg);
    const invSinc: number = sinHalf > 0 ? halfArg / sinHalf : 1;
    bins.push({
      k,
      freqHz,
      cosW,
      sinW,
      coeff: 2 * cosW,
      gainCorrection: invSinc * invSinc * invSinc,
    });
  }

  const binCount: number = bins.length;
  if (binCount === 0) return emptyResult(totalRms);

  // Midpoint-shifted Hann keeps endpoint samples strictly nonzero and satisfies exact 50% COLA
  // for even blockLength with exact sum(w) = L / 2 and sum(w^2) = 3L / 8.
  const weights: Float64Array = new Float64Array(blockLength);
  let windowSum: number = 0;
  let windowSqSum: number = 0;
  if (window === "hann" && blockLength > 1) {
    const invLen: number = twoPi / blockLength;
    for (let n: number = 0; n < blockLength; ++n) {
      const w: number = 0.5 * (1 - AutoMovieGeometryMath.cos((n + 0.5) * invLen));
      weights[n] = w;
      windowSum += w;
      windowSqSum += w * w;
    }
  } else {
    weights.fill(1);
    windowSum = blockLength;
    windowSqSum = blockLength;
  }

  const ampScale: number = windowSum > 0 ? 2 / windowSum : 0;
  const powerScale: number = windowSqSum > 0 ? 2 / (blockLength * windowSqSum) : 0;
  const halfBlock: number = useHalfBlockReuse ? blockLength >> 1 : blockLength;
  const hop: number = useHalfBlockReuse ? halfBlock : blockLength;

  const starts: number[] = [];
  for (let start: number = 0; start + blockLength <= jerkCount; start += hop)
    starts.push(start);
  const hasTail: boolean = starts.at(-1)! + blockLength < jerkCount;
  if (hasTail) starts.push(jerkCount - blockLength);

  // Weight each block by its Voronoi spacing along start offsets on [-hop/2, lastStart + hop/2]
  // so regular blocks receive equal weight `hop`, heavily overlapping tail blocks split weight
  // proportionally without double-counting, and stationary sinusoids remain unbiased.
  const blockCount: number = starts.length;
  const blockWeights: Float64Array = new Float64Array(blockCount);
  let totalBlockWeight: number = 0;
  if (blockCount === 1) {
    blockWeights[0] = 1;
    totalBlockWeight = 1;
  } else {
    const halfHop: number = 0.5 * hop;
    for (let b: number = 0; b < blockCount; ++b) {
      const leftEdge: number = b === 0
        ? starts[0]! - halfHop
        : 0.5 * (starts[b - 1]! + starts[b]!);
      const rightEdge: number = b === blockCount - 1
        ? starts[b]! + halfHop
        : 0.5 * (starts[b]! + starts[b + 1]!);
      const bw: number = rightEdge - leftEdge;
      blockWeights[b] = bw;
      totalBlockWeight += bw;
    }
  }

  let correctedBandPowerSum: number = 0;
  let uncorrectedBandPowerSum: number = 0;
  let correctedPeakAmplitude: number = 0;
  let uncorrectedPeakAmplitude: number = 0;
  let peakHz: number = 0;
  let goertzelOperations: number = 0;

  const recordBin = (
    bin: IBin,
    magSq: number,
    acc: { rawPower: number; corrPower: number },
  ): void => {
    const mag: number = Math.sqrt(magSq);
    const rawAmp: number = mag * ampScale;
    const corrAmp: number = rawAmp * bin.gainCorrection;
    const rawBinPower: number = magSq * powerScale;
    const corrBinPower: number = rawBinPower * bin.gainCorrection * bin.gainCorrection;
    acc.rawPower += rawBinPower;
    acc.corrPower += corrBinPower;
    if (corrAmp > correctedPeakAmplitude) {
      correctedPeakAmplitude = corrAmp;
      uncorrectedPeakAmplitude = rawAmp;
      peakHz = bin.freqHz;
    }
  };

  if (useHalfBlockReuse) {
    // Evaluate non-overlapping half-blocks once across [firstK - 1 .. lastK + 1], then assemble
    // every 50%-overlapped midpoint-Hann block in O(1) via 3-bin frequency-domain convolution.
    const regularBlocks: number = hasTail ? blockCount - 1 : blockCount;
    const halfCount: number = regularBlocks + 1;
    const minK: number = bins[0]!.k - 1;
    const maxK: number = bins[binCount - 1]!.k + 1;
    const extCount: number = maxK - minK + 1;

    const extCos: Float64Array = new Float64Array(extCount);
    const extSin: Float64Array = new Float64Array(extCount);
    const extCoeff: Float64Array = new Float64Array(extCount);
    const extSign: Float64Array = new Float64Array(extCount);
    for (let i: number = 0; i < extCount; ++i) {
      const k: number = minK + i;
      const omega: number = (twoPi * k) / blockLength;
      const cosW: number = AutoMovieGeometryMath.cos(omega);
      const sinW: number = AutoMovieGeometryMath.sin(omega);
      extCos[i] = cosW;
      extSin[i] = sinW;
      extCoeff[i] = 2 * cosW;
      extSign[i] = (k & 1) === 0 ? 1 : -1;
    }

    const phi: number = Math.PI / blockLength;
    const cosPhi: number = AutoMovieGeometryMath.cos(phi);
    const sinPhi: number = AutoMovieGeometryMath.sin(phi);

    let prevReal: Float64Array = new Float64Array(extCount);
    let prevImag: Float64Array = new Float64Array(extCount);
    let currReal: Float64Array = new Float64Array(extCount);
    let currImag: Float64Array = new Float64Array(extCount);
    const rectReal: Float64Array = new Float64Array(extCount);
    const rectImag: Float64Array = new Float64Array(extCount);

    const runHalfBlock = (
      offset: number,
      outReal: Float64Array,
      outImag: Float64Array,
    ): void => {
      for (let i: number = 0; i < extCount; ++i) {
        const cosW: number = extCos[i]!;
        const sinW: number = extSin[i]!;
        const coeff: number = extCoeff[i]!;
        const sign: number = extSign[i]!;
        let sPrev: number = 0;
        let sPrev2: number = 0;
        for (let n: number = 0; n < halfBlock; ++n) {
          const s: number = jerk[offset + n]! + coeff * sPrev - sPrev2;
          sPrev2 = sPrev;
          sPrev = s;
          ++goertzelOperations;
        }
        // G_H(w) = e^{+i w (H - 1)} * S(w) = (-1)^k * e^{-i w} * S(w),
        // so S(w) = (-1)^k * e^{+i w} * G_H(w).
        const gReal: number = sPrev - sPrev2 * cosW;
        const gImag: number = sPrev2 * sinW;
        outReal[i] = sign * (gReal * cosW - gImag * sinW);
        outImag[i] = sign * (gReal * sinW + gImag * cosW);
      }
    };

    runHalfBlock(0, prevReal, prevImag);
    for (let h: number = 1; h < halfCount; ++h) {
      runHalfBlock(h * halfBlock, currReal, currImag);
      for (let i: number = 0; i < extCount; ++i) {
        const sign: number = extSign[i]!;
        rectReal[i] = prevReal[i]! + sign * currReal[i]!;
        rectImag[i] = prevImag[i]! + sign * currImag[i]!;
      }

      const acc = { rawPower: 0, corrPower: 0 };
      for (let j: number = 0; j < binCount; ++j) {
        const bin: IBin = bins[j]!;
        const idx: number = bin.k - minK;
        const xmR: number = rectReal[idx - 1]!;
        const xmI: number = rectImag[idx - 1]!;
        const x0R: number = rectReal[idx]!;
        const x0I: number = rectImag[idx]!;
        const xpR: number = rectReal[idx + 1]!;
        const xpI: number = rectImag[idx + 1]!;
        // Midpoint Hann DFT: 0.5 X[k] - 0.25 e^{+i pi/L} X[k-1] - 0.25 e^{-i pi/L} X[k+1].
        const hReal: number =
          0.5 * x0R -
          0.25 * (cosPhi * xmR - sinPhi * xmI) -
          0.25 * (cosPhi * xpR + sinPhi * xpI);
        const hImag: number =
          0.5 * x0I -
          0.25 * (sinPhi * xmR + cosPhi * xmI) -
          0.25 * (-sinPhi * xpR + cosPhi * xpI);
        recordBin(bin, hReal * hReal + hImag * hImag, acc);
      }
      const bw: number = blockWeights[h - 1]!;
      uncorrectedBandPowerSum += bw * acc.rawPower;
      correctedBandPowerSum += bw * acc.corrPower;

      const tmpR: Float64Array = prevReal;
      const tmpI: Float64Array = prevImag;
      prevReal = currReal;
      prevImag = currImag;
      currReal = tmpR;
      currImag = tmpI;
    }

    if (hasTail) {
      const windowed: Float64Array = new Float64Array(blockLength);
      const offset: number = starts[blockCount - 1]!;
      for (let n: number = 0; n < blockLength; ++n)
        windowed[n] = jerk[offset + n]! * weights[n]!;
      const acc = { rawPower: 0, corrPower: 0 };
      for (let i: number = 0; i < binCount; ++i) {
        const bin: IBin = bins[i]!;
        const magSq: number = runGoertzel(windowed, blockLength, bin);
        goertzelOperations += blockLength;
        recordBin(bin, magSq, acc);
      }
      const bw: number = blockWeights[blockCount - 1]!;
      uncorrectedBandPowerSum += bw * acc.rawPower;
      correctedBandPowerSum += bw * acc.corrPower;
    }
  } else {
    const windowed: Float64Array = new Float64Array(blockLength);
    for (let b: number = 0; b < blockCount; ++b) {
      const offset: number = starts[b]!;
      const bw: number = blockWeights[b]!;
      for (let n: number = 0; n < blockLength; ++n)
        windowed[n] = jerk[offset + n]! * weights[n]!;
      const acc = { rawPower: 0, corrPower: 0 };
      for (let i: number = 0; i < binCount; ++i) {
        const bin: IBin = bins[i]!;
        const magSq: number = runGoertzel(windowed, blockLength, bin);
        goertzelOperations += blockLength;
        recordBin(bin, magSq, acc);
      }
      uncorrectedBandPowerSum += bw * acc.rawPower;
      correctedBandPowerSum += bw * acc.corrPower;
    }
  }

  return {
    correctedBandRms: totalBlockWeight > 0 ? Math.sqrt(correctedBandPowerSum / totalBlockWeight) : 0,
    uncorrectedBandRms: totalBlockWeight > 0 ? Math.sqrt(uncorrectedBandPowerSum / totalBlockWeight) : 0,
    correctedPeakAmplitude,
    uncorrectedPeakAmplitude,
    peakHz,
    totalRms,
    binCount,
    goertzelOperations,
    undecided: false,
  };
}

export namespace auditBandpassJerk {
  /** Inputs for `sinc`-corrected bandpass jerk chatter auditing. */
  export interface IProps {
    /** Uniformly sampled scalar trajectory within one continuous segment (no cuts). */
    readonly samples: Float64Array | readonly number[];

    /** Sampling frequency in Hz (e.g. `24`, `30`, `60`). */
    readonly sampleRate: number;

    /** Lower frequency bound of chatter band in Hz. Defaults to `6`. */
    readonly minHz?: number;

    /** Upper frequency bound of chatter band in Hz. Defaults to `8`. */
    readonly maxHz?: number;

    /** Analysis window (`"hann"` or `"rectangular"`). Defaults to `"hann"`. */
    readonly window?: "hann" | "rectangular";

    /** Maximum window duration in seconds per Goertzel block, keeping bin count O(1). Defaults to `4`. */
    readonly maxWindowSeconds?: number;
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

    /** Number of DFT bins evaluated per block inside `[minHz, maxHz]`. */
    readonly binCount: number;

    /** Exact count of inner Goertzel recurrence steps across all blocks (strictly O(N)). */
    readonly goertzelOperations: number;

    /** `true` when the segment has zero resolvable in-band bins and cannot certify absence of chatter. */
    readonly undecided: boolean;
  }
}

interface IBin {
  readonly k: number;
  readonly freqHz: number;
  readonly cosW: number;
  readonly sinW: number;
  readonly coeff: number;
  readonly gainCorrection: number;
}

function emptyResult(totalRms: number): auditBandpassJerk.IResult {
  return {
    correctedBandRms: 0,
    uncorrectedBandRms: 0,
    correctedPeakAmplitude: 0,
    uncorrectedPeakAmplitude: 0,
    peakHz: 0,
    totalRms,
    binCount: 0,
    goertzelOperations: 0,
    undecided: true,
  };
}

function runGoertzel(
  windowed: Float64Array,
  length: number,
  bin: IBin,
): number {
  let sPrev: number = 0;
  let sPrev2: number = 0;
  const coeff: number = bin.coeff;
  for (let n: number = 0; n < length; ++n) {
    const s: number = windowed[n]! + coeff * sPrev - sPrev2;
    sPrev2 = sPrev;
    sPrev = s;
  }
  const real: number = sPrev - sPrev2 * bin.cosW;
  const imag: number = sPrev2 * bin.sinW;
  return real * real + imag * imag;
}
