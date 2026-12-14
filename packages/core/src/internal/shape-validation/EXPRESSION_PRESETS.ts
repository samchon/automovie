import type { AutoMovieExpressionPreset } from "@automovie/interface";

export const EXPRESSION_PRESETS: ReadonlySet<AutoMovieExpressionPreset> =
  new Set<AutoMovieExpressionPreset>([
    "neutral",
    "happy",
    "angry",
    "sad",
    "relaxed",
    "surprised",
    "aa",
    "ih",
    "ou",
    "ee",
    "oh",
    "blink",
    "blinkLeft",
    "blinkRight",
    "lookUp",
    "lookDown",
    "lookLeft",
    "lookRight",
  ]);
