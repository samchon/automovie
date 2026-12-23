/**
 * Linear reflectance of the skin under the eye over the same person's ordinary
 * skin, per sRGB channel, where the shade is deepest.
 *
 * Source: `sampleSkin` of Humanoit's src/skin/material.js at ab8ca9cf (MIT),
 * which absorbs `exp(-0.24 (0.39, 0.53, 0.27))` there at its own default.
 */
export const HUMAN_SHADE_REFLECTANCE: readonly [number, number, number] = [
  0.911, 0.881, 0.937,
];
