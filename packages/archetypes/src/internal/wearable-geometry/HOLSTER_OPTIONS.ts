import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { HOLSTER_BANDS } from "./HOLSTER_BANDS";

/**
 * Every kind of carrier as one option, so a draw of one kind refuses a
 * dimension that only another kind has.
 */
export const HOLSTER_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeHolster.Dimension>
  >
> = {
  holster: { bands: HOLSTER_BANDS.holster },
  scabbard: { bands: HOLSTER_BANDS.scabbard },
  sheath: { bands: HOLSTER_BANDS.sheath },
  quiver: { bands: HOLSTER_BANDS.quiver },
  pouch: { bands: HOLSTER_BANDS.pouch },
};
