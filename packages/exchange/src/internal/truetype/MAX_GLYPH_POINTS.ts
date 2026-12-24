/**
 * Points of one glyph. The last point of a contour is stored as an unsigned 16-bit index,
 * so no glyph can number more. It also bounds the work of components that repeat others.
 *
 * @reference OpenType specification, "glyf", endPtsOfContours,
 * https://learn.microsoft.com/typography/opentype/spec/glyf
 */
export const MAX_GLYPH_POINTS: number = 65536;
