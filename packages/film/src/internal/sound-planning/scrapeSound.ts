import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieSoundNode,
  IAutoMovieEventSoundGraph,
  IAutoMovieSoundKey,
} from "@automovie/interface";

/** Level of a scrape at 1 m/s, where 1 is full scale. Chosen, not measured. */
const LEVEL: number = 0.1;

/** Centres of the octaves in which the noise is formed, hertz. */
const OCTAVES: readonly number[] = [62.5, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

/**
 * The sound of two surfaces that slide on each other: noise whose power spectrum is
 * proportional to a power of the frequency, as loud as they are fast.
 *
 * The noise is formed octave by octave. An octave of white noise has a power
 * proportional to its width, so its amplitude takes half of the power. All octaves
 * together are as loud for a smooth surface as for a rough one.
 *
 * @reference [FoleyAutomatic](https://doi.org/10.1145/383259.383322): noise shaped by the surface, scaled by the speed
 *
 * @param power Power of the frequency, as `IAutoMovieRigMaterial.scraping` states it.
 * @param speeds Metres per second over the seconds of the sound, at least one key.
 */
export function scrapeSound(
  power: number,
  speeds: readonly IAutoMovieSoundKey[],
): IAutoMovieEventSoundGraph {
  const whole: number = Math.sqrt(
    OCTAVES.reduce((sum, hz): number => sum + AutoMovieGeometryMath.pow(hz, power + 1), 0) /
      OCTAVES.reduce((sum, hz): number => sum + hz, 0),
  );
  return {
    type: "graph",
    seconds: speeds.at(-1)!.at,
    node: {
      type: "gain",
      // The end of a graph is cut, so the last frame fades out.
      gain: speeds.map(({ at, value }, i) => ({ at, value: i === speeds.length - 1 ? 0 : value * LEVEL })),
      input: {
        type: "sum",
        inputs: OCTAVES.map((hz): AutoMovieSoundNode => ({
          type: "gain",
          gain: AutoMovieGeometryMath.pow(hz, power / 2) / whole,
          input: { type: "filter", pass: "band", hz, q: Math.SQRT2, input: { type: "noise" } },
        })),
      },
    },
  };
}
