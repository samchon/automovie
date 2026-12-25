import type { AutoMovieViseme } from "@automovie/interface";

import { AutoMovieHumanSounds } from "../../../skeleton/rig/AutoMovieHumanSounds";

/** The channels of a mouth that makes each sound by its share, 0 to 1. */
export function expressHumanCaptureSounds(
  sounds: Readonly<Partial<Record<AutoMovieViseme, number>>>,
): Readonly<Record<string, number>> {
  const weights: Record<string, number> = {};
  for (const [sound, share] of Object.entries(sounds))
    for (const { of, value } of AutoMovieHumanSounds[sound as AutoMovieViseme])
      weights[of] = (weights[of] ?? 0) + share * value;
  return weights;
}
