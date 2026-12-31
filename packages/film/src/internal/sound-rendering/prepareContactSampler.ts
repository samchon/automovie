import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRandom } from "@automovie/interface";

import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { seededNoise } from "./seededNoise";

/**
 * Prepare the samples of a contact voice at unit level, read in order from zero.
 *
 * Each mode is a damped rotation carried from sample to sample, and each sample
 * of the pulse adds its share to it. After a pulse of one sample the rotation is
 * computed anew every 1024 samples, so the error of the recurrence stays near
 * 1e-13. After a longer pulse it is not, and the error stays below 1e-10.
 *
 * Modes and the contact-noise burst retire once their upper amplitude envelope
 * falls below {@link CONTACT_RETIRE_SHARE} divided by the mode count, so the
 * summed contribution of all retired terms stays strictly below half a 16-bit
 * PCM step (`1 / 65536`) relative to the unit-scale voice.
 */
export function prepareContactSampler(
  voice: IProductionContactVoice,
  sampleRate: number,
  stream: IAutoMovieRandom,
  pulse: Float64Array,
  pulseMeta?: {
    readonly count: number;
    readonly absSumLower: number;
    readonly absSumUpper: number;
    readonly exactAbsSum?: () => number;
  },
  reserve?: (bytes: number) => void,
): (index: number) => number {
  const { burstSeconds, modes } = voice;
  const count: number = modes.length;
  const fullPulseCount: number = Math.max(
    pulse.length,
    pulseMeta?.count ?? pulse.length,
  );
  const isSingleSamplePulse: boolean = fullPulseCount === 1;
  const modeThreshold: number = CONTACT_RETIRE_SHARE / Math.max(1, count);
  const retireEnd = (
    mode: IProductionContactVoice["modes"][number],
    factor: number,
  ): number => {
    const peak: number = Math.abs(mode.gain) * factor;
    return peak <= modeThreshold
      ? fullPulseCount
      : fullPulseCount +
          Math.ceil(
            sampleRate *
              mode.decaySeconds *
              AutoMovieGeometryMath.log(peak / modeThreshold),
          );
  };
  let pulseFactor: number;
  if (pulseMeta !== undefined) {
    const lowFactor: number = Math.max(1, pulseMeta.absSumLower);
    const highFactor: number = Math.max(1, pulseMeta.absSumUpper);
    let ambiguous: boolean = false;
    if (highFactor > lowFactor && count > 1 && pulseMeta.exactAbsSum !== undefined) {
      const lowEnds: number[] = new Array<number>(count);
      const highEnds: number[] = new Array<number>(count);
      for (let m: number = 0; m < count; ++m) {
        lowEnds[m] = retireEnd(modes[m]!, lowFactor);
        highEnds[m] = retireEnd(modes[m]!, highFactor);
      }
      for (let i: number = 0; i < count && !ambiguous; ++i) {
        for (let j: number = i + 1; j < count; ++j) {
          if (lowEnds[i] === highEnds[i] && lowEnds[j] === highEnds[j]) continue;
          if (lowEnds[i]! <= highEnds[j]! && lowEnds[j]! <= highEnds[i]!) {
            ambiguous = true;
            break;
          }
        }
      }
    }
    pulseFactor =
      ambiguous && pulseMeta.exactAbsSum !== undefined
        ? Math.max(1, pulseMeta.exactAbsSum())
        : highFactor;
  } else {
    let pulseAbsSum: number = 0;
    for (let i: number = 0; i < pulse.length; ++i)
      pulseAbsSum += Math.abs(pulse[i]!);
    pulseFactor = Math.max(1, pulseAbsSum);
  }
  const ordered: {
    readonly hz: number;
    readonly decaySeconds: number;
    readonly gain: number;
    readonly endSample: number;
  }[] = modes
    .map((mode) => ({
      hz: mode.hz,
      decaySeconds: mode.decaySeconds,
      gain: mode.gain,
      endSample: retireEnd(mode, pulseFactor),
    }))
    .sort((a, b): number => b.endSample - a.endSample);

  reserve?.(8 * count * Float64Array.BYTES_PER_ELEMENT);
  const stepRe: Float64Array = new Float64Array(count);
  const stepIm: Float64Array = new Float64Array(count);
  const stateRe: Float64Array = new Float64Array(count);
  const stateIm: Float64Array = new Float64Array(count);
  const modeHz: Float64Array = new Float64Array(count);
  const modeDecay: Float64Array = new Float64Array(count);
  const modeGain: Float64Array = new Float64Array(count);
  const modeEnd: Float64Array = new Float64Array(count);
  for (let m: number = 0; m < count; ++m) {
    const mode = ordered[m]!;
    modeHz[m] = mode.hz;
    modeDecay[m] = mode.decaySeconds;
    modeGain[m] = mode.gain;
    modeEnd[m] = mode.endSample;
    const decay: number = AutoMovieGeometryMath.exp(
      -1 / (sampleRate * mode.decaySeconds),
    );
    const omega: number = (2 * Math.PI * mode.hz) / sampleRate;
    stepRe[m] = decay * AutoMovieGeometryMath.cos(omega);
    stepIm[m] = decay * AutoMovieGeometryMath.sin(omega);
  }
  const burstStep: number = AutoMovieGeometryMath.exp(
    -1 / (sampleRate * burstSeconds),
  );
  const burstEnd: number =
    CONTACT_MODES.noiseShare <= CONTACT_RETIRE_SHARE
      ? 0
      : Math.ceil(
          sampleRate *
            burstSeconds *
            AutoMovieGeometryMath.log(
              CONTACT_MODES.noiseShare / CONTACT_RETIRE_SHARE,
            ),
        );
  let burst: number = 1;
  let activeCount: number = count;
  return (index: number): number => {
    while (activeCount > 0 && index >= modeEnd[activeCount - 1]!) --activeCount;
    if (!isSingleSamplePulse && index < pulse.length) {
      const impulse: number = pulse[index]!;
      for (let m: number = 0; m < activeCount; ++m)
        stateRe[m] = stateRe[m]! + modeGain[m]! * impulse;
    }
    if ((index & 1023) === 0) {
      const t: number = index / sampleRate;
      if (index < burstEnd)
        burst = AutoMovieGeometryMath.exp(-t / burstSeconds);
      if (isSingleSamplePulse) {
        for (let m: number = 0; m < activeCount; ++m) {
          const level: number =
            modeGain[m]! * AutoMovieGeometryMath.exp(-t / modeDecay[m]!);
          const phase: number = 2 * Math.PI * modeHz[m]! * t;
          stateRe[m] = level * AutoMovieGeometryMath.cos(phase);
          stateIm[m] = level * AutoMovieGeometryMath.sin(phase);
        }
      }
    }
    let value: number =
      index < burstEnd && burst > 0
        ? seededNoise(stream, index) * CONTACT_MODES.noiseShare * burst
        : 0;
    for (let m: number = 0; m < activeCount; ++m) {
      const re: number = stateRe[m]!;
      const im: number = stateIm[m]!;
      value += im;
      stateRe[m] = re * stepRe[m]! - im * stepIm[m]!;
      stateIm[m] = re * stepIm[m]! + im * stepRe[m]!;
    }
    if (index < burstEnd) burst *= burstStep;
    return value;
  };
}

/**
 * Amplitude retirement floor (`1 / 131072`, half of half a 16-bit PCM step)
 * applied separately to the burst and to the summed mode tail so retired terms
 * contribute strictly less than half a 16-bit quantization step (`1 / 65536`).
 */
const CONTACT_RETIRE_SHARE: number = 1 / 131072;
