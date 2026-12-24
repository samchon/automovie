/**
 * Extinction of red, green and blue light in a full hollow of the skin.
 *
 * ESTIMATE: the pore contrast of 0.3. The source starts from 0.56, over which the
 * pores of light skin stand as brown specks.
 *
 * @reference Humanoit src/skin/material.js at ab8ca9cf (MIT), `sampleSkin`: the
 *   ratio of the three extinctions.
 */
export const HUMAN_SKIN_HOLLOW_EXTINCTION: readonly number[] = [
  0.3 * 0.3,
  0.3 * 0.39,
  0.3 * 0.45,
];
