import type {
  AutoMovieExpressionPreset,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

// Preserve the mouth mapping from the render lip-sync gate (4f14fe342a,
// VISEME_PRESETS.ts). Closed lips have no matching vowel preset.
export const VISEME_PRESETS: readonly [keyof IAutoMovieHumanVisemeWeights, AutoMovieExpressionPreset][] = [
  ["TH", "ih"],
  ["DD", "ih"],
  ["kk", "ih"],
  ["CH", "ou"],
  ["SS", "ee"],
  ["nn", "ih"],
  ["RR", "ou"],
  ["aa", "aa"],
  ["E", "ee"],
  ["I", "ih"],
  ["O", "oh"],
  ["U", "ou"],
];
