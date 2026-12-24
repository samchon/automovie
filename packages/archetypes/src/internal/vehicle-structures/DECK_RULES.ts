import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { DECK_ISO_5480_SOURCE } from "../watercraft-geometry/DECK_ISO_5480_SOURCE";

/** What the standard allows of each measurement of a guardrail. */
export const DECK_RULES: Readonly<
  Record<
    AutoMovieArchetypeDeck.DrawnDimension,
    IAutoMovieModelLimit<AutoMovieArchetypeDeck.Dimension>
  >
> = {
  height: ruleLimit(
    "m",
    1,
    null,
    `${DECK_ISO_5480_SOURCE}: 5.1.1, the toprails' height at least 1 000 mm, to the toprail's top`,
  ),
  toprail: ruleLimit(
    "m",
    0.034,
    null,
    `${DECK_ISO_5480_SOURCE}: 5.3.1, steel toprails of tubes of minimum 34 mm outside diameter`,
  ),
  wall: ruleLimit(
    "m",
    0.0026,
    null,
    `${DECK_ISO_5480_SOURCE}: 5.3.1, a wall thickness of at least 2,6 mm`,
  ),
  rail: ruleLimit(
    "m",
    0.019,
    null,
    `${DECK_ISO_5480_SOURCE}: 5.3.3, lower rails of solid round bars of at least 19 mm diameter`,
  ),
  lowest: ruleLimit(
    "m",
    0,
    0.23,
    `${DECK_ISO_5480_SOURCE}: 5.1.2, the opening below the lowest trajectory 230 mm maximum, to the rail's underside`,
  ),
  opening: ruleLimit(
    "m",
    0,
    0.38,
    `${DECK_ISO_5480_SOURCE}: 5.1.3, the opening between the upper trajectories 380 mm maximum`,
  ),
  spacing: ruleLimit(
    "m",
    0,
    1.5,
    `${DECK_ISO_5480_SOURCE}: 5.1.4, the distance between stanchions 1 500 mm maximum`,
  ),
  breadth: ruleLimit(
    "m",
    0.06,
    0.06,
    `${DECK_ISO_5480_SOURCE}: 5.2, stanchions of steel flat bars of 60 mm x 15 mm`,
  ),
  thickness: ruleLimit(
    "m",
    0.015,
    0.015,
    `${DECK_ISO_5480_SOURCE}: 5.2, stanchions of steel flat bars of 60 mm x 15 mm`,
  ),
};
