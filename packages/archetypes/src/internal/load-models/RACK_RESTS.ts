/**
 * The heights a competition rack must hold a bar at, metres.
 *
 * @reference IPF Technical Rules Book, January 2026, p. 10, Squat Racks 2,
 *   https://www.powerlifting.sport/fileadmin/ipf/data/rules/technical-rules/english/IPF_Technical_Rules_Book_2026_1_January_2026.pdf#page=10:
 *   the lowest setting and the least height of the highest one.
 */
export const RACK_RESTS: Readonly<{ lowest: number; highest: number }> = {
  lowest: 1,
  highest: 1.7,
};
