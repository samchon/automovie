import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeChoppingBlock } from "../../models/props/equipment/AutoMovieArchetypeChoppingBlock";
import { CHOPPING_BLOCK_STAGED_SOURCE } from "../hand-tool-geometry/CHOPPING_BLOCK_STAGED_SOURCE";

/** Staged bands. */
export const CHOPPING_BLOCK_BANDS: Readonly<
  Record<AutoMovieArchetypeChoppingBlock.Dimension, IAutoMovieModelBand>
> = {
  radius: AutoMovieArchetypeBand.metres(
    0.2,
    0.28,
    CHOPPING_BLOCK_STAGED_SOURCE,
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.4,
    0.5,
    CHOPPING_BLOCK_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    35,
    70,
    CHOPPING_BLOCK_STAGED_SOURCE,
    true,
  ),
};
