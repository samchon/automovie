/**
 * The die made when no size is given. A common six-sided die is 1.6 cm across
 * (English Wikipedia, Dice, read 2026-11-21); its bevel, its pips and their
 * spacing are shares of the side, which are estimates.
 */
export const DIE = {
  side: 0.016,
  edge: 0.06,
  pip: 0.18,
  pipSpacing: 0.25,
} as const;
