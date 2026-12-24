import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/**
 * The chest pocket of a jacket. Its place and its width are shares of the front's width
 * at the chest. Its depth is authored.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/jaeger/src/options.mjs`:
 *   the defaults of the chest pocket's options.
 */
export const JAEGER_POCKET: Shirt.IPocket = {
  /** The middle of the mouth, from the centre (`chestPocketPlacement`). */
  centre: 0.52,

  /** `chestPocketWidth`. */
  width: 0.37,

  /** Degrees the mouth rises toward the side (`chestPocketAngle`). */
  angle: 2.5,

  /** Of the armhole's depth. */
  depth: 0.5,
};
