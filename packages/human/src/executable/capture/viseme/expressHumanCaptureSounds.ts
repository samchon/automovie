import type {
  AutoMovieViseme,
  IAutoMovieExpression,
} from "@automovie/interface";

import { AutoMovieHumanSounds } from "../../../skeleton/rig/AutoMovieHumanSounds";

/** The expression of a mouth that makes each sound by its share, 0 to 1. */
export function expressHumanCaptureSounds(
  sounds: Readonly<Partial<Record<AutoMovieViseme, number>>>,
): IAutoMovieExpression {
  const weights: Map<string, number> = new Map();
  for (const [sound, share] of Object.entries(sounds))
    for (const { of, value } of AutoMovieHumanSounds[sound as AutoMovieViseme])
      weights.set(of, (weights.get(of) ?? 0) + share * value);
  return {
    preset: "neutral",
    intensity: 1,
    blendshapes: [...weights].map(([channel, weight]) => ({ channel, weight })),
  };
}
