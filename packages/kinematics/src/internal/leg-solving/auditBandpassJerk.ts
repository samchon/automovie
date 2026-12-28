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
 * - `"rectangular"` uses strictly non-overlapping unique sample ownership (any final partial tail
 *   is zero-padded to `blockLength` with energy normalized by `jerkCount`), providing uniform unit
 *   energy weighting (`w[n]^2 === 1`) across every sample with zero tail double-counting or deflation.
 * - `"hann"` is a tapered spectral diagnostic using midpoint Hann weights (`w[n] > 0` everywhere)
 *   with 50% overlap (`hop = L / 2` for even `L`, where `w[n] + w[n + H] === 1` COLA holds exactly;
 *   squared energy modulates smoothly between `0.5` and `1.0` across a quarter-hop for point impulses).
 *   When `L = 2H` is even and reuse is cheaper than direct windowing, non-overlapping half-blocks run
 *   Goertzel once per sample (further folding even bins `k mod 4 ∈ {0, 2}` to length `H / 2` when `H`
 *   is even) and assemble Hann bins via exact 3-bin frequency-domain convolution. Odd `blockLength` is
 *   preserved directly rather than rounded down so narrow requested frequency bands never lose bins.
 *   A partial final window retains the same hop and contributes only its actual squared weights.
 *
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
  let a = samples[0]!;
  let b = samples[1]!;
  let c = samples[2]!;
  for (let n: number = 0; n < jerkCount; ++n) {
    const d = samples[n + 3]!;
    const val: number = (d - 3 * c + 3 * b - a) * fsCubed;
    a = b;
    b = c;
    c = d;
    jerk[n] = val;
    totalSq += val * val;
  }
  const totalRms: number = Math.sqrt(totalSq / jerkCount);

  // Preserve exact integer maxBlock (even or odd) so narrow frequency bands never lose bins.
  const maxBlock: number = Math.max(1, Math.round(maxWindowSeconds * sampleRate));
  const blockLength: number = jerkCount <= maxBlock ? jerkCount : maxBlock;
  // Round the candidate range outwards, then test the frequency itself.
  // Dividing by a rounded bin width first can drop a closed endpoint.
  const kStart: number = Math.max(1, Math.floor((minHz * blockLength) / sampleRate));
  const kEnd: number = Math.min(
    Math.floor((blockLength - 1) / 2),
    Math.ceil((maxHz * blockLength) / sampleRate),
  );
  const twoPi: number = 2 * Math.PI;
  const bins: IBin[] = [];
  for (let k: number = kStart; k <= kEnd; ++k) {
    const freqHz: number = (k * sampleRate) / blockLength;
    if (freqHz < minHz || freqHz > maxHz) continue;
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

  // Resolvable positive bins require L >= 3. Over these complete periods
  // the first and second cosine harmonics sum to zero.
  const windowSum: number = window === "hann" ? blockLength / 2 : blockLength;
  const windowSqSum: number = window === "hann" ? 3 * blockLength / 8 : blockLength;
  const ampScale: number = windowSum > 0 ? 2 / windowSum : 0;
  const powerScale: number = windowSqSum > 0 ? 2 / (blockLength * windowSqSum) : 0;

  let correctedPeakAmplitude: number = 0;
  let uncorrectedPeakAmplitude: number = 0;
  let peakHz: number = 0;
  let goertzelOperations: number = 0;
  let foldingAdditions: number = 0;

  // Track raw and sinc-compensated maxima independently so peak raw amplitude is never
  // overwritten by a weaker raw bin that wins only after sinc^-3 amplification.
  const updatePeak = (bin: IBin, magSq: number): void => {
    const rawAmp: number = Math.sqrt(magSq) * ampScale;
    const corrAmp: number = rawAmp * bin.gainCorrection;
    if (rawAmp > uncorrectedPeakAmplitude) uncorrectedPeakAmplitude = rawAmp;
    if (corrAmp > correctedPeakAmplitude) {
      correctedPeakAmplitude = corrAmp;
      peakHz = bin.freqHz;
    }
  };

  if (window === "rectangular") {
    // Trailing zeros only rotate the complex coefficient, preserving its magnitude.
    let correctedEnergySum: number = 0;
    let uncorrectedEnergySum: number = 0;
    const invL: number = 2 / blockLength;
    for (let offset: number = 0; offset < jerkCount; offset += blockLength) {
      const take: number = Math.min(blockLength, jerkCount - offset);
      for (const bin of bins) {
        const { real, imag, steps } = runGoertzelComplex(jerk, offset, take, bin.coeff, bin.cosW, bin.sinW);
        const magSq: number = real * real + imag * imag;
        goertzelOperations += steps;
        updatePeak(bin, magSq);
        const rawEnergy: number = magSq * invL;
        uncorrectedEnergySum += rawEnergy;
        correctedEnergySum += rawEnergy * bin.gainCorrection * bin.gainCorrection;
      }
    }
    return {
      correctedBandRms: Math.sqrt(correctedEnergySum / jerkCount),
      uncorrectedBandRms: Math.sqrt(uncorrectedEnergySum / jerkCount),
      correctedPeakAmplitude,
      uncorrectedPeakAmplitude,
      peakHz,
      totalRms,
      binCount,
      goertzelOperations,
      foldingAdditions,
      undecided: false,
    };
  }

  // Keep the hop fixed even for a partial last window. Moving the last
  // centre back would give the same packet two almost identical windows.
  const isEvenBlock: boolean = blockLength % 2 === 0;
  const halfBlock: number = Math.floor(blockLength / 2);
  const remaining: number = jerkCount - blockLength;
  const regularBlocks: number = 1 + Math.floor(remaining / halfBlock);
  const hasTail: boolean = remaining % halfBlock !== 0;
  let correctedBandPowerSum: number = 0;
  let uncorrectedBandPowerSum: number = 0;
  let effectiveBlockWeightSum: number = 0;

  const minK: number = bins[0]!.k - 1;
  const maxK: number = bins[binCount - 1]!.k + 1;
  const extCount: number = maxK - minK + 1;
  const canQuarterFold: boolean = isEvenBlock && (halfBlock & 1) === 0;
  const quarterBlock: number = halfBlock >> 1;

  // Compute exact recurrence cost of half-block reuse (with even-k quarter folding) vs direct
  // windowed Goertzel, choosing half-block reuse only when blockLength is even and strictly cheaper.
  let oddExtCount: number = 0;
  let evenMod0Count: number = 0;
  let evenMod2Count: number = 0;
  for (let k: number = minK; k <= maxK; ++k) {
    if ((k & 1) !== 0) ++oddExtCount;
    else if ((k & 3) === 0) ++evenMod0Count;
    else ++evenMod2Count;
  }
  const perHalfSteps: number = canQuarterFold
    ? oddExtCount * halfBlock + (evenMod0Count + evenMod2Count) * quarterBlock
    : extCount * halfBlock;
  const perHalfFolds: number = canQuarterFold
    ? ((evenMod0Count > 0 ? quarterBlock : 0) + (evenMod2Count > 0 ? quarterBlock : 0))
    : 0;
  const reuseWork: number = (regularBlocks + 1) * (perHalfSteps + perHalfFolds);
  const directWork: number = regularBlocks * blockLength * binCount;
  const useHalfBlockReuse: boolean = isEvenBlock && regularBlocks > 0 && reuseWork < directWork;

  if (useHalfBlockReuse) {
    // Reuse trig constants from `bins` for interior bins; only compute the 2 edge bins minK and maxK.
    const extCos: Float64Array = new Float64Array(extCount);
    const extSin: Float64Array = new Float64Array(extCount);
    const extCoeff: Float64Array = new Float64Array(extCount);
    const extSign: Int8Array = new Int8Array(extCount);
    const extKind: Uint8Array = new Uint8Array(extCount); // 0 = odd (full H), 1 = k%4==0 (Q plus), 2 = k%4==2 (Q minus)
    for (let i: number = 0; i < extCount; ++i) {
      const k: number = minK + i;
      const existing: IBin | undefined = bins[i - 1];
      let cosW: number;
      let sinW: number;
      if (existing !== undefined) {
        cosW = existing.cosW;
        sinW = existing.sinW;
      } else {
        const omega: number = (twoPi * k) / blockLength;
        cosW = AutoMovieGeometryMath.cos(omega);
        sinW = AutoMovieGeometryMath.sin(omega);
      }
      extCos[i] = cosW;
      extSin[i] = sinW;
      extCoeff[i] = 2 * cosW;
      extSign[i] = (k & 1) === 0 ? 1 : -1;
      extKind[i] = !canQuarterFold || (k & 1) !== 0 ? 0 : (k & 3) === 0 ? 1 : 2;
    }

    const phi: number = Math.PI / blockLength;
    const cosPhi: number = AutoMovieGeometryMath.cos(phi);
    const sinPhi: number = AutoMovieGeometryMath.sin(phi);

    const halfCount: number = regularBlocks + 1;
    let prevReal: Float64Array = new Float64Array(extCount);
    let prevImag: Float64Array = new Float64Array(extCount);
    let currReal: Float64Array = new Float64Array(extCount);
    let currImag: Float64Array = new Float64Array(extCount);
    const rectReal: Float64Array = new Float64Array(extCount);
    const rectImag: Float64Array = new Float64Array(extCount);
    const foldPlus: Float64Array | null = canQuarterFold && evenMod0Count > 0 ? new Float64Array(quarterBlock) : null;
    const foldMinus: Float64Array | null = canQuarterFold && evenMod2Count > 0 ? new Float64Array(quarterBlock) : null;

    const runHalfBlock = (
      offset: number,
      outReal: Float64Array,
      outImag: Float64Array,
    ): void => {
      if (foldPlus !== null) {
        for (let n: number = 0; n < quarterBlock; ++n) {
          foldPlus[n] = jerk[offset + n]! + jerk[offset + quarterBlock + n]!;
        }
        foldingAdditions += quarterBlock;
      }
      if (foldMinus !== null) {
        for (let n: number = 0; n < quarterBlock; ++n) {
          foldMinus[n] = jerk[offset + n]! - jerk[offset + quarterBlock + n]!;
        }
        foldingAdditions += quarterBlock;
      }
      for (let i: number = 0; i < extCount; ++i) {
        const cosW: number = extCos[i]!;
        const sinW: number = extSin[i]!;
        const coeff: number = extCoeff[i]!;
        const kind: number = extKind[i]!;
        let gReal: number;
        let gImag: number;
        let phaseSign: number;
        if (kind === 0) {
          const { real, imag, steps } = runGoertzelComplex(jerk, offset, halfBlock, coeff, cosW, sinW);
          goertzelOperations += steps;
          gReal = real;
          gImag = imag;
          // G_H(w) = e^{+i w (H - 1)} S(w) = (-1)^k e^{-i w} S(w).
          phaseSign = extSign[i]!;
        } else {
          const buf: Float64Array = kind === 1 ? foldPlus! : foldMinus!;
          const { real, imag, steps } = runGoertzelComplex(buf, 0, quarterBlock, coeff, cosW, sinW);
          goertzelOperations += steps;
          gReal = real;
          gImag = imag;
          // For even k, G_Q(w) = e^{+i w (Q - 1)} S(w) = e^{+i pi k / 2} e^{-i w} S(w),
          // where e^{+i pi k / 2} = +1 for k % 4 === 0 (kind === 1) and -1 for k % 4 === 2 (kind === 2).
          phaseSign = kind === 1 ? 1 : -1;
        }
        outReal[i] = phaseSign * (gReal * cosW - gImag * sinW);
        outImag[i] = phaseSign * (gReal * sinW + gImag * cosW);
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
        const magSq: number = hReal * hReal + hImag * hImag;
        updatePeak(bin, magSq);
        const rawBinPower: number = magSq * powerScale;
        uncorrectedBandPowerSum += rawBinPower;
        correctedBandPowerSum += rawBinPower * bin.gainCorrection * bin.gainCorrection;
      }
      effectiveBlockWeightSum += 1;

      const tmpR: Float64Array = prevReal;
      const tmpI: Float64Array = prevImag;
      prevReal = currReal;
      prevImag = currImag;
      currReal = tmpR;
      currImag = tmpI;
    }
  }

  // Reuse one set of tapers and one buffer for all direct transforms.
  // For a short last block, divide by the energy of the weights used.
  if (!useHalfBlockReuse || hasTail) {
    const firstBlock: number = useHalfBlockReuse ? regularBlocks : 0;
    const count: number = regularBlocks + (hasTail ? 1 : 0);
    const size: number = Math.min(blockLength, jerkCount - firstBlock * halfBlock);
    const windowed = new Float64Array(size);
    const weights = new Float64Array(size);
    const step: number = twoPi / blockLength;
    for (let n = 0; n < size; ++n)
      weights[n] = 0.5 * (1 - AutoMovieGeometryMath.cos((n + 0.5) * step));
    for (let block = firstBlock; block < count; ++block) {
      const offset: number = block * halfBlock;
      const length: number = Math.min(blockLength, jerkCount - offset);
      for (let n = 0; n < length; ++n)
        windowed[n] = jerk[offset + n]! * weights[n]!;
      for (const bin of bins) {
        const { magSq, steps } = runGoertzel(windowed, length, bin.coeff, bin.cosW, bin.sinW);
        goertzelOperations += steps;
        updatePeak(bin, magSq);
        const rawBinPower: number = magSq * powerScale;
        uncorrectedBandPowerSum += rawBinPower;
        correctedBandPowerSum += rawBinPower * bin.gainCorrection * bin.gainCorrection;
      }
      if (length === blockLength) ++effectiveBlockWeightSum;
      else {
        let energy: number = 0;
        for (let n = 0; n < length; ++n) energy += weights[n]! * weights[n]!;
        effectiveBlockWeightSum += energy / windowSqSum;
      }
    }
  }

  return {
    correctedBandRms: effectiveBlockWeightSum > 0 ? Math.sqrt(correctedBandPowerSum / effectiveBlockWeightSum) : 0,
    uncorrectedBandRms: effectiveBlockWeightSum > 0 ? Math.sqrt(uncorrectedBandPowerSum / effectiveBlockWeightSum) : 0,
    correctedPeakAmplitude,
    uncorrectedPeakAmplitude,
    peakHz,
    totalRms,
    binCount,
    goertzelOperations,
    foldingAdditions,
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

    /** Uncompensated maximum discrete 3rd-difference sinusoidal jerk amplitude inside `[minHz, maxHz]` (units/s³). */
    readonly uncorrectedPeakAmplitude: number;

    /** Frequency (Hz) of the strongest `sinc`-compensated in-band bin, or `0` if no bin fell in band. */
    readonly peakHz: number;

    /** Total discrete 3rd-difference jerk RMS across all frequencies (units/s³). */
    readonly totalRms: number;

    /** Number of DFT bins evaluated per block inside `[minHz, maxHz]`. */
    readonly binCount: number;

    /** Exact count of inner Goertzel recurrence steps across all blocks (strictly O(N)). */
    readonly goertzelOperations: number;

    /** Exact count of half-block folding additions used by even-k quarter-block reuse. */
    readonly foldingAdditions: number;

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
    foldingAdditions: 0,
    undecided: true,
  };
}

function runGoertzelComplex(
  data: Float64Array,
  offset: number,
  length: number,
  coeff: number,
  cosW: number,
  sinW: number,
): { readonly real: number; readonly imag: number; readonly steps: number } {
  let sPrev: number = 0;
  let sPrev2: number = 0;
  let steps: number = 0;
  for (let n: number = 0; n < length; ++n) {
    const s: number = data[offset + n]! + coeff * sPrev - sPrev2;
    sPrev2 = sPrev;
    sPrev = s;
    ++steps;
  }
  return {
    real: sPrev - sPrev2 * cosW,
    imag: sPrev2 * sinW,
    steps,
  };
}

function runGoertzel(
  windowed: Float64Array,
  length: number,
  coeff: number,
  cosW: number,
  sinW: number,
): { readonly magSq: number; readonly steps: number } {
  const { real, imag, steps } = runGoertzelComplex(windowed, 0, length, coeff, cosW, sinW);
  return { magSq: real * real + imag * imag, steps };
}
