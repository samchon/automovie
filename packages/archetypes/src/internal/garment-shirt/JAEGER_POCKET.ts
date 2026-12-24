/**
 * The chest pocket of a jacket. Both lengths are shares of the front's width at
 * the chest.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/jaeger/src/options.mjs`:
 *   the defaults of the chest pocket's options.
 */
export const JAEGER_POCKET = {
  /** The middle of the mouth, from the centre (`chestPocketPlacement`). */
  centre: 0.52,

  /** `chestPocketWidth`. */
  width: 0.37,

  /** Degrees the mouth rises toward the side (`chestPocketAngle`). */
  angle: 2.5,
} as const;
