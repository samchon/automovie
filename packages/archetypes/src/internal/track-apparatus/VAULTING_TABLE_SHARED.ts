import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { VAULTING_TABLE_NORMS_SOURCE } from "./VAULTING_TABLE_NORMS_SOURCE";

/**
 * The bands every table shares.
 */
export const VAULTING_TABLE_SHARED: Readonly<
  Partial<Record<"length" | "width" | "mass", IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(
    1.19,
    1.21,
    VAULTING_TABLE_NORMS_SOURCE,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.89,
    0.91,
    VAULTING_TABLE_NORMS_SOURCE,
  ),
};
