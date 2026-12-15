import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDeck } from "../../vehicles/water/AutoMovieArchetypeDeck";
import { DECK_ISO_5480_SOURCE } from "../watercraft-geometry/DECK_ISO_5480_SOURCE";

/**
 * The band of each drawn dimension, each the standard's single figure at its
 * limit.
 */
export const DECK_BANDS: Readonly<
  Record<Exclude<AutoMovieArchetypeDeck.Dimension, "mass">, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    1,
    1,
    `${DECK_ISO_5480_SOURCE}: 5.1.1, the toprails' height at least 1 000 mm, to the toprail's top`,
  ),
  toprail: AutoMovieArchetypeBand.metres(
    0.034,
    0.034,
    `${DECK_ISO_5480_SOURCE}: 5.3.1, steel toprails of tubes of minimum 34 mm outside diameter`,
  ),
  wall: AutoMovieArchetypeBand.metres(
    0.0026,
    0.0026,
    `${DECK_ISO_5480_SOURCE}: 5.3.1, a wall thickness of at least 2,6 mm`,
  ),
  rail: AutoMovieArchetypeBand.metres(
    0.019,
    0.019,
    `${DECK_ISO_5480_SOURCE}: 5.3.3, lower rails of solid round bars of at least 19 mm diameter`,
  ),
  lowest: AutoMovieArchetypeBand.metres(
    0.23,
    0.23,
    `${DECK_ISO_5480_SOURCE}: 5.1.2, the opening below the lowest trajectory 230 mm maximum, to the rail's underside`,
  ),
  opening: AutoMovieArchetypeBand.metres(
    0.38,
    0.38,
    `${DECK_ISO_5480_SOURCE}: 5.1.3, the opening between the upper trajectories 380 mm maximum`,
  ),
  spacing: AutoMovieArchetypeBand.metres(
    1.5,
    1.5,
    `${DECK_ISO_5480_SOURCE}: 5.1.4, the distance between stanchions 1 500 mm maximum`,
  ),
  breadth: AutoMovieArchetypeBand.metres(
    0.06,
    0.06,
    `${DECK_ISO_5480_SOURCE}: 5.2, stanchions of steel flat bars of 60 mm x 15 mm`,
  ),
  thickness: AutoMovieArchetypeBand.metres(
    0.015,
    0.015,
    `${DECK_ISO_5480_SOURCE}: 5.2, stanchions of steel flat bars of 60 mm x 15 mm`,
  ),
};
