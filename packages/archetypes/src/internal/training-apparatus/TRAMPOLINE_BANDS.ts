import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { TRAMPOLINE_FIG_SOURCE } from "../balance-apparatus/TRAMPOLINE_FIG_SOURCE";

/** The band of each trampoline dimension. */
export const TRAMPOLINE_BANDS: Readonly<
  Record<AutoMovieArchetypeTrampoline.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.6,
    1.155,
    `${TRAMPOLINE_FIG_SOURCE}; a backyard bed stands lower (an estimate)`,
    true,
  ),
  width: AutoMovieArchetypeBand.metres(2.14, 2.14, TRAMPOLINE_FIG_SOURCE),
  length: AutoMovieArchetypeBand.metres(4.28, 4.28, TRAMPOLINE_FIG_SOURCE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    80,
    150,
    "an estimate; the norm states no mass",
    true,
  ),
};
