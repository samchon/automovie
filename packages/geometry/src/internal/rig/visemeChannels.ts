import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";

import type { IFaceShapes } from "../expression-channels/IFaceShapes";

/** Weights of the channels by which a face speaks, before they are bounded. */
export function visemeChannels(
  input: IAutoMovieHumanVisemeWeights,
  { presets, mouths }: IFaceShapes,
): Map<string, number> {
  const weights = new Map<string, number>();
  for (const [key, preset] of mouths) {
    const value = input[key];
    if (value === undefined) continue;
    const weight = Math.min(1, Math.max(0, value));
    weights.set(preset, (weights.get(preset) ?? 0) + weight);
    for (const [channel, factor] of presets[preset] ?? [])
      weights.set(channel, (weights.get(channel) ?? 0) + weight * factor);
  }
  return weights;
}
