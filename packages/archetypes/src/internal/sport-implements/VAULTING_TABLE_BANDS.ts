import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { VAULTING_TABLE_NORMS_SOURCE } from "../track-apparatus/VAULTING_TABLE_NORMS_SOURCE";
import { VAULTING_TABLE_SHARED } from "../track-apparatus/VAULTING_TABLE_SHARED";

/** The band of each free vaulting table dimension, by kind. */
export const VAULTING_TABLE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeVaultingTable.Kind,
    Readonly<
      Record<AutoMovieArchetypeVaultingTable.Dimension, IAutoMovieModelBand>
    >
  >
> = {
  men: {
    ...VAULTING_TABLE_SHARED,
    height: AutoMovieArchetypeBand.metres(
      1.34,
      1.36,
      VAULTING_TABLE_NORMS_SOURCE,
      true,
    ),
  },
  women: {
    ...VAULTING_TABLE_SHARED,
    height: AutoMovieArchetypeBand.metres(
      1.24,
      1.26,
      VAULTING_TABLE_NORMS_SOURCE,
      true,
    ),
  },
};
