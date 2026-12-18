import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { VAULTING_TABLE_NORMS_SOURCE } from "./VAULTING_TABLE_NORMS_SOURCE";

/**
 * The bands every table shares.
 */
export const VAULTING_TABLE_SHARED: Readonly<
  Record<"length" | "width" | "mass", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    1.19,
    1.21,
    VAULTING_TABLE_NORMS_SOURCE,
    true,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.89,
    0.91,
    VAULTING_TABLE_NORMS_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    80,
    120,
    "an estimate of a steel-based competition table; no maker's figure was read",
    true,
  ),
};
