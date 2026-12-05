import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeTap } from "../../architecture/AutoMovieArchetypeTap";

/**
 * The bands of a basin's mixer: the basin mixer `createTap` cites.
 */
export const SANITARY_TAP: Readonly<
  Partial<
    Record<AutoMovieArchetypeSanitary.Dimension, IAutoMovieArchetypeBand>
  >
> = {
  tapHeight: AutoMovieArchetypeTap.BANDS.height,
  tapReach: AutoMovieArchetypeTap.BANDS.reach,
  tapOutlet: AutoMovieArchetypeTap.BANDS.outlet,
};
