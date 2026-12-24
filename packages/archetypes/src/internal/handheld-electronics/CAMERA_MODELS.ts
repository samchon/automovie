import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";

/**
 * Compact cameras. The thickness is the body without the lens and the depth has the
 * lens. The mass includes the battery and the card.
 *
 * @reference Ricoh, GR III specifications,
 *   https://www.ricoh-imaging.co.jp/english/products/gr-3/spec/: `grIII`.
 * @reference Fujifilm, X100VI specifications,
 *   https://fujifilm-dsc.com/en/manual/x100vi/technical_notes/spec/: `x100vi`,
 *   its thickness the thinnest part, 33.2 mm.
 */
export const CAMERA_MODELS: Readonly<
  Record<
    AutoMovieArchetypeCamera.Model,
    Readonly<Record<AutoMovieArchetypeCamera.Dimension, number>>
  >
> = {
  grIII: {
    width: 0.1094,
    height: 0.0619,
    thickness: 0.0265,
    depth: 0.0332,
    mass: 0.257,
  },
  x100vi: {
    width: 0.128,
    height: 0.0748,
    thickness: 0.0332,
    depth: 0.0553,
    mass: 0.521,
  },
};
