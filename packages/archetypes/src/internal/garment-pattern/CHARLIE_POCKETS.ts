/**
 * Where FreeSewing's chinos have their pockets, the defaults of the options:
 * `designs/charlie/src/front.mjs` and `back.mjs` of freesewing/freesewing
 * `8a8de5a271` (MIT, Joost De Cock), https://github.com/freesewing/freesewing.
 * Every figure is a share of the straight line across the piece's waist.
 */
export const CHARLIE_POCKETS = {
  /** A slanted front mouth, from the side (`frontPocketSlantWidth`). */
  front: { side: 0.25 },

  /** A level back mouth (`backPocket*Placement` and `backPocketWidth`). */
  back: {
    /** Its middle, from the centre seam. */
    centre: 0.55,

    /** Its distance below the waist. */
    below: 0.24,

    width: 0.55,
  },
} as const;
