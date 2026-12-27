import type {
  IAutoMovieEventSoundGraph,
  IAutoMovieSoundKey,
} from "@automovie/interface";

/**
 * The sound of two surfaces that slide on each other: noise whose power spectrum is
 * proportional to a power of the frequency, as loud as they are fast. A smooth
 * surface is as loud as a rough one.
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
  return {
    type: "graph",
    seconds: speeds.at(-1)!.at,
    node: {
      type: "gain",
      // The end of a graph is cut, so the last frame fades out.
      gain: speeds.map(({ at, value }, i) => ({ at, value: i === speeds.length - 1 ? 0 : value * LEVEL })),
      input: { type: "noise", power },
    },
  };
}

/** Level of a scrape at 1 m/s, where 1 is full scale. Chosen, not measured. */
const LEVEL: number = 0.11;
