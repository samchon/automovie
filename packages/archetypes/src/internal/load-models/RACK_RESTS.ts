/**
 * The heights a competition rack must hold a bar at, metres.
 *
 * @reference https://www.powerlifting.sport/fileadmin/ipf/data/rules/technical-rules/english/IPF_Technical_Rules_Book_2026_1_January_2026.pdf#page=10
 */
export const RACK_RESTS: Readonly<{ lowest: number; highest: number }> = {
  lowest: 1,
  highest: 1.7,
};
