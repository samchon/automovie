import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { FOREST_AXE_FOREST_AXE_SHOP_SOURCE } from "./FOREST_AXE_FOREST_AXE_SHOP_SOURCE";
import { FOREST_AXE_FOREST_AXE_SOURCE } from "./FOREST_AXE_FOREST_AXE_SOURCE";

/**
 * The forest axe's bands; it has no drawn shaft diameter.
 */
export const FOREST_AXE_BANDS: Readonly<
  Partial<
    Record<AutoMovieArchetypeLongTool.Dimension, IAutoMovieArchetypeBand>
  >
> = {
  length: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    0.65,
    `${FOREST_AXE_FOREST_AXE_SOURCE}; ${FOREST_AXE_FOREST_AXE_SHOP_SOURCE}`,
  ),
  edge: AutoMovieArchetypeBand.metres(
    3.5 * AutoMovieArchetypeUnits.INCH,
    0.09,
    `${FOREST_AXE_FOREST_AXE_SOURCE}; ${FOREST_AXE_FOREST_AXE_SHOP_SOURCE}`,
  ),
  headLength: AutoMovieArchetypeBand.metres(
    0.163,
    0.163,
    `${FOREST_AXE_FOREST_AXE_SHOP_SOURCE}; where the handle sits in the head no maker's page, the Axe Book or a retailer gives, and no drawing was found, so the handle's back stands flush with the poll, a provisional construction from which the edge's reach ahead of the handle follows`,
    true,
  ),
  headMass: AutoMovieArchetypeBand.of(
    "kg",
    0.9,
    2 * AutoMovieArchetypeUnits.POUND,
    `${FOREST_AXE_FOREST_AXE_SOURCE}; ${FOREST_AXE_FOREST_AXE_SHOP_SOURCE}`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1.2,
    1.2,
    `${FOREST_AXE_FOREST_AXE_SOURCE}; ${FOREST_AXE_FOREST_AXE_SHOP_SOURCE}`,
  ),
};
