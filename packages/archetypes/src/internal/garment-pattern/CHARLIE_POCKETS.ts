import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";

/**
 * Where chinos have their pockets. Every figure of `front` and `back` is a share of the
 * straight line across the piece's waist.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/charlie/src/front.mjs`
 *   and `back.mjs`: the defaults of the pockets' options.
 */
export const CHARLIE_POCKETS: Trousers.IMouths = {
  /**
   * A slanted front mouth, from the side (`frontPocketSlantWidth`), and its bag, of the rest
   * of the waist (`frontPocketWidth`).
   */
  front: { side: 0.25, bag: 0.55 },

  /** A level back mouth (`backPocket*Placement` and `backPocketWidth`). */
  back: {
    /** Its middle, from the centre seam. */
    centre: 0.55,

    /** Its distance below the waist. */
    below: 0.24,

    width: 0.55,
  },

  /** An estimate: cloth enough to sew beside a mouth where no seam allowance keeps it. */
  clear: 0.005,

  /**
   * An estimate: a cut has no width, but both lips need places of their own. It shows as a
   * gap of 3 mm in a mouth of 15 cm while the cloth lies flat.
   */
  gap: 0.02,

  /** An estimate: the lip is turned once. It changes how stiff the mouth is. */
  plies: 2,
};
