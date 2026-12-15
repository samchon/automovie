import type { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { TAP_BANDS } from "./TAP_BANDS";

/**
 * The bands of a basin's mixer: the basin mixer `createTap` cites.
 */
export const SANITARY_TAP: Readonly<
  Partial<
    Record<AutoMovieArchetypeSanitary.Dimension, IAutoMovieArchetypeBand>
  >
> = {
  tapHeight: TAP_BANDS.height,
  tapReach: TAP_BANDS.reach,
  tapOutlet: TAP_BANDS.outlet,
};
