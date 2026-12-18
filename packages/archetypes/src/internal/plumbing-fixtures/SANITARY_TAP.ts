import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { TAP_BANDS } from "./TAP_BANDS";

/** The bands of a basin's mixer: those of the mixer tap. */
export const SANITARY_TAP: Readonly<
  Partial<Record<AutoMovieArchetypeSanitary.Dimension, IAutoMovieModelBand>>
> = {
  tapHeight: TAP_BANDS.height,
  tapReach: TAP_BANDS.reach,
  tapOutlet: TAP_BANDS.outlet,
};
