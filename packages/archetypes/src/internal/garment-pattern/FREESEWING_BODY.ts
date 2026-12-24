/**
 * Body measures that the blocks use and a garment's caller may leave out.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT),
 *   `packages/models/src/neckstimate.mjs`: the measures of its standing bodies.
 */
export const FREESEWING_BODY = {
  /**
   * Waist to hip bone, of the waist to the seat: 125 over 250 mm of its women's
   * body (lines 46 and 48). Its men's body has 130 over 270.
   */
  waistToHips: 125 / 250,
} as const;
