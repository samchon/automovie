/**
 * Kleshnev's rhythm, the drive's share of the stroke cycle linear in the
 * stroke rate, 0.84 r + 25.1 percent (ISBS 1996, p. 321): the share per stroke
 * a minute and the share at none.
 */
export const BOAT_RECIPE_RHYTHM: Readonly<{ slope: number; intercept: number }> = {
  slope: 0.0084,
  intercept: 0.251,
};
