import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieProductionSoundCue,
  IAutoMovieRandom,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IRenderProductionSoundCueSampleRanges } from "./IRenderProductionSoundCueSampleRanges";
import { noiseStream } from "./noiseStream";
import { seededNoise } from "./seededNoise";

/**
 * What each bus sounds like before its recording exists: the amplitude of
 * seeded noise and pure tones of a frequency in Hz and an amplitude. They only
 * have to be audible and to tell the buses apart in a draft.
 */
const STAND_INS: Readonly<
  Record<
    IAutoMovieProductionSoundCue["bus"],
    { noise: number; tones: readonly (readonly [number, number])[] }
  >
> = {
  effects: { noise: 0.16, tones: [] },
  music: {
    noise: 0,
    tones: [
      [110, 0.18],
      [165, 0.12],
      [220, 0.08],
    ],
  },
  ambience: { noise: 0.09, tones: [[48, 0.04]] },
  dialogue: { noise: 0, tones: [[175, 0.08]] },
};

/**
 * Make the sound that stands in for a cue whose recording was not supplied, one
 * sample for each sample the cue is heard. It is read at the cue's own source
 * position, so a trimmed cue differs as its recording would.
 *
 * Pure tones advance by unit-circle rotation with periodic re-anchoring every
 * 1024 samples so cumulative phase drift stays near `1e-13`, well below both
 * binary32 storage and 16-bit PCM quantization.
 */
export function standInCue(
  cue: IAutoMovieProductionSoundCue,
  range: IRenderProductionSoundCueSampleRanges,
  sampleRate: number,
  work?: IAutoMovieWorkObserver,
): Float32Array {
  const { noise, tones } = STAND_INS[cue.bus];
  const stream: IAutoMovieRandom = noiseStream(cue.seed);
  const length: number = range.presentation.end - range.presentation.start;
  const output: Float32Array = new Float32Array(length);
  const toneCount: number = tones.length;
  const release = work?.reserve(4 * toneCount * Float64Array.BYTES_PER_ELEMENT);
  try {
    work?.debit("operations", length * (toneCount + (noise === 0 ? 0 : 1)));
    work?.debit("traversed", output.byteLength);
    const stepCos: Float64Array = new Float64Array(toneCount);
    const stepSin: Float64Array = new Float64Array(toneCount);
    const stateCos: Float64Array = new Float64Array(toneCount);
    const stateSin: Float64Array = new Float64Array(toneCount);
    const omegaScale: number = (2 * Math.PI) / sampleRate;
    for (let t: number = 0; t < toneCount; ++t) {
      const omega: number = omegaScale * tones[t]![0];
      stepCos[t] = AutoMovieGeometryMath.cos(omega);
      stepSin[t] = AutoMovieGeometryMath.sin(omega);
    }
    const sourceStart: number = range.source.start;
    for (let index: number = 0; index < length; ++index) {
      const at: number = sourceStart + index;
      if ((index & 1023) === 0) {
        for (let t: number = 0; t < toneCount; ++t) {
          const phase: number = omegaScale * tones[t]![0] * at;
          stateCos[t] = AutoMovieGeometryMath.cos(phase);
          stateSin[t] = AutoMovieGeometryMath.sin(phase);
        }
      }
      let value: number = noise === 0 ? 0 : noise * seededNoise(stream, at);
      for (let t: number = 0; t < toneCount; ++t) {
        const c: number = stateCos[t]!;
        const s: number = stateSin[t]!;
        value += tones[t]![1] * s;
        const sc: number = stepCos[t]!;
        const ss: number = stepSin[t]!;
        stateCos[t] = c * sc - s * ss;
        stateSin[t] = s * sc + c * ss;
      }
      output[index] = value;
    }
    return output;
  } finally {
    release?.();
  }
}
