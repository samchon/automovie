/**
 * Lightest strand of a head of hair over its mean one.
 *
 * Vertex colours only darken, so the material carries the lightest strand and
 * the strands carry the rest. The bound is that of Humanoit at ab8ca9cf (MIT):
 * a strand of 1.48 that flies off by 1.23 in `children` of its
 * src/hair-studio/curves.js, times 1.06 at the tip in `shadeFiber` of its
 * strand-detail.js.
 */
export const HUMAN_HAIR_BRIGHTEST: number = 1.48 * 1.23 * 1.06;
