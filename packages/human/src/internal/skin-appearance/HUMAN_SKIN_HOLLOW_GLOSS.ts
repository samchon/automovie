/**
 * Change of the skin's gloss in a full hollow.
 *
 * `oil` is lost, over the oil of the body: 0.24 against 0.28 times 0.61. `roughness`
 * is gained.
 *
 * @reference Humanoit src/skin/material.js at ab8ca9cf (MIT), `sampleSkin`: both
 *   changes. It also adds 0.85 times the variance of the slopes that a texel cannot
 *   hold, 0.0074 at most, which is left out; https://github.com/azakhary/humanoit
 */
export const HUMAN_SKIN_HOLLOW_GLOSS: Readonly<Record<"oil" | "roughness", number>> =
  Object.freeze({ oil: 0.24 / (0.28 * 0.61), roughness: 0.119 });
