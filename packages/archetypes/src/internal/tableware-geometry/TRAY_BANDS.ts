import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";

/**
 * Cited non-provisional bands by kind. Catalogue models fix outer width, depth
 * and height; mass, wall thickness, basket grip diameter and handle clearance
 * are supplied explicitly by the author.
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
