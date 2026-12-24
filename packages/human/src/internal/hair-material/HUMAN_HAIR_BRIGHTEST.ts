/**
 * Lightest strand of a head of hair over its mean one.
 *
 * Vertex colours only darken, so the material carries the lightest strand and
 * the strands carry the rest.
 *
 * @reference Humanoit src/hair-studio/curves.js at ab8ca9cf (MIT), `children`: a strand
 *   of 1.48 that flies off by 1.23.
 * @reference Humanoit src/hair-studio/strand-detail.js at ab8ca9cf (MIT), `shadeFiber`:
 *   the lighter tip.
 */
export const HUMAN_HAIR_BRIGHTEST: number = 1.48 * 1.23 * 1.06;
