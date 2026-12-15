import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStageFootwear } from "../../props/equipment/AutoMovieArchetypeStageFootwear";

/**
 * Authored internal coarse footwear sizes in metres.
 */
export const STAGE_FOOTWEAR_BANDS: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.21,
    0.36,
    "Clear length of the coarse footwear proxy",
    true,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.1,
    0.17,
    "Clear standing foot opening of the coarse proxy",
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.035,
    0.085,
    "Coarse footwear wall height above the sole",
    true,
  ),
};
