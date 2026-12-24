/**
 * Change of the skin's gloss in a full hollow, `sampleSkin` of Humanoit's
 * src/skin/material.js at ab8ca9cf (MIT).
 *
 * `oil` is lost, over the oil of the body: 0.24 against 0.28 times 0.61. `roughness`
 * is gained. The source also adds 0.85 times the variance of the slopes that a
 * texel cannot hold. That is 0.0074 at most and is left out.
 */
export const HUMAN_SKIN_HOLLOW_GLOSS: Readonly<Record<"oil" | "roughness", number>> =
  Object.freeze({ oil: 0.24 / (0.28 * 0.61), roughness: 0.119 });
