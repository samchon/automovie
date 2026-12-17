/**
 * The openings of a trunk piece as shares of its size: coarse authoring choices,
 * not measurements of a historical neckline or body.
 *
 * - `neck`: the neck opening's breadth of the piece's.
 * - `shoulder`: the height of the neck opening of the piece's.
 * - `arm`: the height of the arm openings of the piece's.
 * - `spread`: a mail shirt's trunk of its whole spread, sleeves included.
 */
export const ARMOUR_TORSO_COVER = {
  neck: 1 / 3,
  shoulder: 1 / 6,
  arm: 1 / 3,
  spread: 1 / 3,
} as const;
