import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLongTool } from "../../../props/AutoMovieArchetypeLongTool";
import { ForestAxeData } from "../ForestAxeData";

/**
 * The forest axe's bands; it has no drawn shaft diameter.
 */
export const BANDS: Readonly<
  Partial<
    Record<AutoMovieArchetypeLongTool.Dimension, IAutoMovieArchetypeBand>
  >
> = {
  length: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    0.65,
    `${ForestAxeData.FOREST_AXE}; ${ForestAxeData.FOREST_AXE_SHOP}`,
  ),
  edge: AutoMovieArchetypeBand.metres(
    3.5 * AutoMovieArchetypeUnits.INCH,
    0.09,
    `${ForestAxeData.FOREST_AXE}; ${ForestAxeData.FOREST_AXE_SHOP}`,
  ),
  headLength: AutoMovieArchetypeBand.metres(
    0.163,
    0.163,
    `${ForestAxeData.FOREST_AXE_SHOP}; where the handle sits in the head no maker's page, the Axe Book or a retailer gives, and no drawing was found, so the handle's back stands flush with the poll, a provisional construction from which the edge's reach ahead of the handle follows`,
    true,
  ),
  headMass: AutoMovieArchetypeBand.of(
    "kg",
    0.9,
    2 * AutoMovieArchetypeUnits.POUND,
    `${ForestAxeData.FOREST_AXE}; ${ForestAxeData.FOREST_AXE_SHOP}`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1.2,
    1.2,
    `${ForestAxeData.FOREST_AXE}; ${ForestAxeData.FOREST_AXE_SHOP}`,
  ),
};
