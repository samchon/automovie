import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";

/**
 * Published ranges of a tray and a basket, of which there are none.
 *
 * A model fixes the outer size, and the author states every other dimension.
 */
export const TRAY_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTray.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeTray.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  tray: {},
  basket: {},
};
