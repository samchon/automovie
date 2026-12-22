import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";

/**
 * Published transit straps, each with its length in metres and its mass in
 * kilograms with one of its clamping pieces.
 *
 * @reference HAPPICH, Halteschlaufen / Straps catalogue (02/2018), pp. 76 and
 *   78, https://www.hug-technik.com/media/e0/f3/9f/1688027593/2.8.4._Halteschlaufen.pdf:
 *   625 mm straps mounted without a rotary catch lock, 100, 125 or 150 g by
 *   clamping piece, and 673 mm straps mounted with one, 110, 135 or 160 g. The
 *   catalogue's +/-4 mm length tolerance is not modelled.
 */
export const HANDHOLD_STRAPS: Readonly<
  Record<
    AutoMovieArchetypeHandhold.Strap,
    IAutoMovieModelOption<AutoMovieArchetypeHandhold.Dimension>
  >
> = {
  "625 mm, 100 g": { figures: { length: 0.625, mass: 0.1 } },
  "625 mm, 125 g": { figures: { length: 0.625, mass: 0.125 } },
  "625 mm, 150 g": { figures: { length: 0.625, mass: 0.15 } },
  "673 mm, 110 g": { figures: { length: 0.673, mass: 0.11 } },
  "673 mm, 135 g": { figures: { length: 0.673, mass: 0.135 } },
  "673 mm, 160 g": { figures: { length: 0.673, mass: 0.16 } },
};
