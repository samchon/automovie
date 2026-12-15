import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDiveMask } from "../../props/equipment/AutoMovieArchetypeDiveMask";
import { DIVE_MASK_STAGED_SOURCE } from "./DIVE_MASK_STAGED_SOURCE";

/** The band of each free dimension. */
export const DIVE_MASK_BANDS: Readonly<
  Record<AutoMovieArchetypeDiveMask.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    0.14,
    0.17,
    DIVE_MASK_STAGED_SOURCE,
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.07,
    0.09,
    DIVE_MASK_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.15,
    0.25,
    DIVE_MASK_STAGED_SOURCE,
    true,
  ),
};
