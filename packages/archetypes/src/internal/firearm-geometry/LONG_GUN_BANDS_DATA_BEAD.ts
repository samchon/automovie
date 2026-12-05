import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A bead's or a front sight's height above the barrel's line, which no maker or
 * record publishes: an estimate.
 */
export const LONG_GUN_BANDS_DATA_BEAD: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.015,
  0.025,
  "a bead's or a front sight's height above the barrel's line, an estimate: no maker or record publishes it (searched: Mossberg's, Marlin's and Ruger's pages, TM 9-1270, FM 23-10, Museums Victoria's musket record; records-firearms-rifles.md, records-firearms-flintlock.md)",
  true,
);
