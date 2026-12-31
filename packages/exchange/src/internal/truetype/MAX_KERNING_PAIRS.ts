/**
 * Maximum expanded kerning pairs returned from one font decode by default.
 *
 * OpenType `kern` format 0 counts pairs in a 16-bit unsigned integer (`nPairs`,
 * ISO/IEC 14496-22 §5.7.4), so 65,536 bounds both GPOS class-kerning expansion and
 * multi-code-point glyph expansion before unbounded memory allocation.
 *
 * @reference OpenType specification, `kern` format 0 `nPairs` (uint16),
 * https://learn.microsoft.com/typography/opentype/spec/kern
 */
export const MAX_KERNING_PAIRS: number = 65_536;
