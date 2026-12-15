import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStageJacket } from "../../props/equipment/AutoMovieArchetypeStageJacket";

/**
 * The bounds of authored coarse garment dimensions in metres.
 */
export const STAGE_JACKET_BANDS: Readonly<
  Record<AutoMovieArchetypeStageJacket.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    0.36,
    0.6,
    "Coarse wardrobe prop across its torso",
    true,
  ),
  depth: AutoMovieArchetypeBand.metres(
    0.24,
    0.42,
    "Coarse wardrobe prop around its torso",
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    0.45,
    0.69,
    "Coarse wardrobe prop along its back",
    true,
  ),
  sleeveWidth: AutoMovieArchetypeBand.metres(
    0.12,
    0.2,
    "Clear opening of a loose short sleeve",
    true,
  ),
  sleeveLength: AutoMovieArchetypeBand.metres(
    0.04,
    0.08,
    "Coarse length of a short sleeve",
    true,
  ),
  zipTravel: AutoMovieArchetypeBand.metres(
    0.13,
    0.27,
    "Visible pull distance across the front of the stage garment",
    true,
  ),
};
