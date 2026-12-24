import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/**
 * The proportions of a body block and its sleeve, on which the shirt is drawn.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/brian/src/base.mjs`
 *   and `sleevecap.mjs`: the defaults of the options.
 */
export const BRIAN_BLOCK: Shirt.IBlock = {
  /** The armhole's pitch, of half the shoulder width (`base.mjs` 39). */
  pitch: 0.98,

  /** What the front armhole is cut deeper, of the chest's girth (`base.mjs` 53). */
  deeper: 0.002,

  /** Both control points of the front neck toward its corner (`base.mjs` 203-204). */
  neck: { centre: 0.55, shoulder: 0.65 },

  /**
   * The sleeve cap, every figure a share of the sleeve's girth unless it says
   * otherwise (`sleevecap.mjs` 155-173).
   */
  cap: {
    /** Height before it is fitted (`sleevecapTopFactorY`, `armholeDepthFactor`). */
    height: 0.45 * 0.55,

    /** Share of the half width that fitting the cap leaves alone. */
    width: 0.9,

    /** Pitch points, of the half width and of the height. */
    pitch: { front: { x: 0.55, y: 0.33 }, back: { x: 0.6, y: 0.33 } },

    /**
     * The four quadrants from the front underarm over the top to the back one:
     * the distance from the chord and the two handles along it.
     */
    quadrants: [
      { offset: 0.017, before: 0.1, after: 0.15 },
      { offset: 0.035, before: 0.15, after: 0.1 },
      { offset: 0.025, before: 0.1, after: 0.08 },
      { offset: 0.01, before: 0.07, after: 0.063 },
    ],
  },
};
