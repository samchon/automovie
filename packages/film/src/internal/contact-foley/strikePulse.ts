import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieEventSound } from "@automovie/interface";

/** Number of samples in one strike pulse at `sampleRate`. */
export function strikePulseCount(
  strike: IAutoMovieEventSound.IStrike | undefined,
  sampleRate: number,
): number {
  return Math.max(1, Math.round((strike?.seconds ?? 0) * sampleRate));
}

/**
 * The force of a strike on each sample of the contact, as shares of its impulse
 * that add up to one: `1 − cos(2πt / T)` over the contact time `T`. A strike that
 * declares none, or is shorter than a sample, is one sample.
 *
 * @reference van den Doel, Kry and Pai 2001, "FoleyAutomatic: physically-based
 * sound effects for interactive simulation and animation", the force of a hard impact:
 * https://www.cs.mcgill.ca/~kry/pubs/foleyautomatic/foleyautomatic.pdf
 */
export function strikePulse(
  strike: IAutoMovieEventSound.IStrike | undefined,
  sampleRate: number,
  maxLength?: number,
  fullCount?: number,
): Float64Array {
  const count: number = fullCount ?? strikePulseCount(strike, sampleRate);
  const length: number =
    maxLength === undefined
      ? count
      : Math.max(0, Math.min(count, maxLength));
  const out: Float64Array = new Float64Array(length);
  if (length === 0) return out;
  if (count === 1) {
    out[0] = 1;
    return out;
  }
  const invCount: number = 1 / count;
  const half: number = Math.ceil(count / 2);
  const limit: number = Math.min(length, half);
  const step: number = (2 * Math.PI) / count;
  const halfStep: number = Math.PI / count;
  if (limit === 1) {
    const value: number = (1 - AutoMovieGeometryMath.cos(halfStep)) * invCount;
    out[0] = value;
    if (length === count) out[count - 1] = value;
    return out;
  }
  const stepCos: number = AutoMovieGeometryMath.cos(step);
  const stepSin: number = AutoMovieGeometryMath.sin(step);
  let c: number = 0;
  let s: number = 0;
  for (let index: number = 0; index < limit; ++index) {
    if ((index & 1023) === 0) {
      const angle: number = step * index + halfStep;
      c = AutoMovieGeometryMath.cos(angle);
      s = AutoMovieGeometryMath.sin(angle);
    } else {
      const nextC: number = c * stepCos - s * stepSin;
      const nextS: number = s * stepCos + c * stepSin;
      c = nextC;
      s = nextS;
    }
    const value: number = (1 - c) * invCount;
    out[index] = value;
    const mirror: number = count - 1 - index;
    if (mirror < length) out[mirror] = value;
  }
  return out;
}
