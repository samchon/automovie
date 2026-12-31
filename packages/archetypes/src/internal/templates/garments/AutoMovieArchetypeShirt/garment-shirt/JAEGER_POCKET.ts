import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/**
 * The chest pocket of a jacket. Its place and its width are shares of the
 * front's width at the chest. Its depth is an estimate.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the defaults of the
 *   options of the chest pocket of its jacket
 */
export const JAEGER_POCKET: AutoMovieArchetypeShirt.IPocket = {
  /** The middle of the mouth, from the centre (`chestPocketPlacement`). */
  centre: 0.52,

  /** `chestPocketWidth`. */
  width: 0.37,

  /** Degrees the mouth rises toward the side (`chestPocketAngle`). */
  angle: 2.5,

  /** Of the armhole's depth. */
  depth: 0.5,
};
