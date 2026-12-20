import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";

import { EXPRESSION_PRESET_CHANNELS as presets } from "../expression-channels/EXPRESSION_PRESET_CHANNELS";
import { VISEME_PRESETS } from "./VISEME_PRESETS";

export function visemeChannels(input: IAutoMovieHumanVisemeWeights): Map<string, number> {
  const weights = new Map<string, number>();
  for (const [key, preset] of VISEME_PRESETS) {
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
