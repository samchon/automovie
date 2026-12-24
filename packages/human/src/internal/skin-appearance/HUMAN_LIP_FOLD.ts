/**
 * Light that the seam between closed lips takes from each linear sRGB channel.
 *
 * @reference Humanoit src/portrait/vermilion.js at ab8ca9cf (MIT), `colourLips`: what its
 *   `recess` takes of an open lip, `(0.48, 0.62, 0.57) * 0.71`.
 */
export const HUMAN_LIP_FOLD: readonly [number, number, number] = [0.341, 0.44, 0.405];
