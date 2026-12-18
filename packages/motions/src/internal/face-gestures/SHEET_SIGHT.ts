/**
 * How far from the eyes a handheld text is read, metres, and how far below the
 * head's own line the eyes look at it, degrees.
 *
 * Standing readers hold text 36.2 cm away (Bababekova et al. 2011), their eyes
 * turned down 15 degrees (provisional). Walking readers hold it 33.3 cm away and
 * look down 10.3 degrees.
 *
 * @see https://doi.org/10.1007/s00221-021-06267-6
 */
export const SHEET_SIGHT = {
  still: { distance: 0.362, down: 15 },
  walking: { distance: 0.333, down: 10.3 },
} as const;
