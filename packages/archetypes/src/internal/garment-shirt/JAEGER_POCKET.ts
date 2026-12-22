/**
 * The chest pocket of FreeSewing's jacket, the defaults of its options:
 * `designs/jaeger/src/options.mjs` of freesewing/freesewing `8a8de5a271` (MIT,
 * Joost De Cock), https://github.com/freesewing/freesewing. Both lengths are
 * shares of the front's width at the chest.
 */
export const JAEGER_POCKET = {
  /** The middle of the mouth, from the centre (`chestPocketPlacement`). */
  centre: 0.52,

  /** `chestPocketWidth`. */
  width: 0.37,

  /** Degrees the mouth rises toward the side (`chestPocketAngle`). */
  angle: 2.5,
} as const;
