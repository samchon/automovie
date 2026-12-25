/**
 * Sizes of a rack whose author states none, metres.
 *
 * `lowest` is a bar's axis on the lowest hole and `pitch` the distance between
 * two holes. `front` and `rear`, the feet ahead of an upright and behind it,
 * are estimated.
 *
 * @reference IPF Technical Rules Book, January 2026, p. 10, Squat Racks 2,
 *   https://www.powerlifting.sport/fileadmin/ipf/data/rules/technical-rules/english/IPF_Technical_Rules_Book_2026_1_January_2026.pdf#page=10:
 *   from 1.00 m at intervals of 25 mm.
 */
export const RACK_REFERENCE: Readonly<Record<"lowest" | "pitch" | "front" | "rear", number>> = {
  lowest: 1,
  pitch: 0.025,
  front: 0.3,
  rear: 0.6,
};
