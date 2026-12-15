import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePoolWater } from "../../sport/field/AutoMovieArchetypePoolWater";

/** Provisional authoring spans from one lane to a full pool surface. */
export const POOL_WATER_BANDS: Readonly<
  Record<AutoMovieArchetypePoolWater.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    2.5,
    25,
    "Pool water staging span",
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    5,
    50,
    "Pool water staging span",
    true,
  ),
};
