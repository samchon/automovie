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
 */
export function prepareContactSampler(
  voice: IProductionContactVoice,
  sampleRate: number,
  stream: IAutoMovieRandom,
  pulse: Float64Array,
): (index: number) => number {
  const { burstSeconds, modes } = voice;
  const count: number = modes.length;
  const stepRe: Float64Array = new Float64Array(count);
  const stepIm: Float64Array = new Float64Array(count);
  const stateRe: Float64Array = new Float64Array(count);
  const stateIm: Float64Array = new Float64Array(count);
  for (const [m, mode] of modes.entries()) {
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
  let burst: number = 1;
  return (index: number): number => {
    if (pulse.length > 1 && index < pulse.length)
      for (const [m, mode] of modes.entries())
        stateRe[m] = stateRe[m]! + mode.gain * pulse[index]!;
    if ((index & 1023) === 0) {
      const t: number = index / sampleRate;
      burst = AutoMovieGeometryMath.exp(-t / burstSeconds);
      if (pulse.length === 1) for (const [m, mode] of modes.entries()) {
        const level: number =
          mode.gain * AutoMovieGeometryMath.exp(-t / mode.decaySeconds);
        const phase: number = 2 * Math.PI * mode.hz * t;
        stateRe[m] = level * AutoMovieGeometryMath.cos(phase);
        stateIm[m] = level * AutoMovieGeometryMath.sin(phase);
      }
    }
    let value: number = burst > 0
      ? seededNoise(stream, index) * CONTACT_MODES.noiseShare * burst
      : 0;
    for (let m: number = 0; m < count; ++m) {
      const re: number = stateRe[m]!;
      const im: number = stateIm[m]!;
      value += im;
      stateRe[m] = re * stepRe[m]! - im * stepIm[m]!;
      stateIm[m] = re * stepIm[m]! + im * stepRe[m]!;
    }
    burst *= burstStep;
    return value;
  };
}
