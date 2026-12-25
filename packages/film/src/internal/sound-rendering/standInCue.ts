import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieProductionSoundCue,
  IAutoMovieRandom,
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
 */
export function standInCue(
  cue: IAutoMovieProductionSoundCue,
  range: IRenderProductionSoundCueSampleRanges,
  sampleRate: number,
): Float32Array {
  const { noise, tones } = STAND_INS[cue.bus];
  const stream: IAutoMovieRandom = noiseStream(cue.seed);
  return Float32Array.from(
    { length: range.presentation.end - range.presentation.start },
    (_: unknown, index: number): number => {
      const at: number = range.source.start + index;
      let value: number = noise === 0 ? 0 : noise * seededNoise(stream, at);
      for (const [hz, amplitude] of tones)
        value +=
          amplitude * AutoMovieGeometryMath.sin((2 * Math.PI * hz * at) / sampleRate);
      return value;
    },
  );
}
