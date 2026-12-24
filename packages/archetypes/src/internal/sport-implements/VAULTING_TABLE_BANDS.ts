import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { VAULTING_TABLE_NORMS_SOURCE } from "../track-apparatus/VAULTING_TABLE_NORMS_SOURCE";

/** The top of every table. */
const TOP = {
  length: AutoMovieArchetypeBand.metres(1.19, 1.21, VAULTING_TABLE_NORMS_SOURCE),
  width: AutoMovieArchetypeBand.metres(0.89, 0.91, VAULTING_TABLE_NORMS_SOURCE),
} as const;

/** The band of each free vaulting table dimension, by kind. */
export const VAULTING_TABLE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeVaultingTable.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeVaultingTable.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  men: {
    ...TOP,
    height: AutoMovieArchetypeBand.metres(
      1.34,
      1.36,
      VAULTING_TABLE_NORMS_SOURCE,
    ),
  },
  women: {
    ...TOP,
    height: AutoMovieArchetypeBand.metres(
      1.24,
      1.26,
      VAULTING_TABLE_NORMS_SOURCE,
    ),
  },
};
