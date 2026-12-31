/**
 * Longest step of the first tries, in steps of the ranked program.
 *
 * Without ranks a step only has to be near enough for the next one to correct it. So a shift goes to 0.7 of the reach
 * and a turn to 1 radian, where the ranked program stops at a half of each. A solid that no such step brings near needs
 * no row, so the rows of the solids read the same numbers.
 */
export const DIRECT_STEPS: { readonly shift: number; readonly turn: number } = { shift: 1.4, turn: 2 };
