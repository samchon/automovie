import { AutoMovieGeometryExpressionPresetChannels as presets } from "@automovie/geometry";
import type { AutoMovieExpressionPreset, IAutoMovieHumanVisemeWeights } from "@automovie/interface";

// Preserve the mouth mapping from the render lip-sync gate (4f14fe342a,
// VISEME_PRESETS.ts). Closed lips have no matching vowel preset.
const mapping: readonly [keyof IAutoMovieHumanVisemeWeights, AutoMovieExpressionPreset][] = [
  ["TH", "ih"], ["DD", "ih"], ["kk", "ih"], ["CH", "ou"], ["SS", "ee"], ["nn", "ih"],
  ["RR", "ou"], ["aa", "aa"], ["E", "ee"], ["I", "ih"], ["O", "oh"], ["U", "ou"],
];

export function visemeChannels(input: IAutoMovieHumanVisemeWeights): Map<string, number> {
  const weights = new Map<string, number>();
  for (const [key, preset] of mapping) {
    const value = input[key];
    if (value === undefined) continue;
    if (!Number.isFinite(value)) throw new RangeError("Nonfinite viseme weight for " + key);
    const weight = Math.min(1, Math.max(0, value));
    weights.set(preset, (weights.get(preset) ?? 0) + weight);
    for (const [channel, factor] of presets[preset] ?? [])
      weights.set(channel, (weights.get(channel) ?? 0) + weight * factor);
  }
  return weights;
}
