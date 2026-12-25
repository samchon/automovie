import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { together } from "../authored-measures/together";
import { FOREST_AXE_FOREST_AXE_SHOP_SOURCE } from "./FOREST_AXE_FOREST_AXE_SHOP_SOURCE";
import { FOREST_AXE_FOREST_AXE_SOURCE } from "./FOREST_AXE_FOREST_AXE_SOURCE";
import type { LongImplementDrawBands } from "./LongImplementDrawBands";

/**
 * The forest axe's bands; it has no drawn shaft diameter.
 */
export const FOREST_AXE_BANDS: LongImplementDrawBands["forestAxe"] = {
  length: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    0.65,
    together(FOREST_AXE_FOREST_AXE_SOURCE, FOREST_AXE_FOREST_AXE_SHOP_SOURCE),
  ),
  edge: AutoMovieArchetypeBand.metres(
    3.5 * AutoMovieArchetypeUnits.INCH,
    0.09,
    together(FOREST_AXE_FOREST_AXE_SOURCE, FOREST_AXE_FOREST_AXE_SHOP_SOURCE),
  ),
  headLength: AutoMovieArchetypeBand.value(
    "m",
    0.163,
    FOREST_AXE_FOREST_AXE_SHOP_SOURCE,
  ),
  headMass: AutoMovieArchetypeBand.of(
    "kg",
    0.9,
    2 * AutoMovieArchetypeUnits.POUND,
    together(FOREST_AXE_FOREST_AXE_SOURCE, FOREST_AXE_FOREST_AXE_SHOP_SOURCE),
  ),
  mass: AutoMovieArchetypeBand.value(
    "kg",
    1.2,
    together(FOREST_AXE_FOREST_AXE_SOURCE, FOREST_AXE_FOREST_AXE_SHOP_SOURCE),
  ),
};
