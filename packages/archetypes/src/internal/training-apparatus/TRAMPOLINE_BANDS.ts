import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";

/**
 * The norm that sizes a competition trampoline.
 */
const TRAMPOLINE_FIG_SOURCE: string = "Fédération Internationale de Gymnastique, Apparatus Norms, the trampoline: a frame 5.05 m by 2.91 m, its bed 4.28 m by 2.14 m, 1.155 m above the floor";

/** The band of each trampoline dimension. */
export const TRAMPOLINE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeTrampoline.Dimension, IAutoMovieModelBand>>
> = {
  height: AutoMovieArchetypeBand.metres(1.155, 1.155, TRAMPOLINE_FIG_SOURCE),
  width: AutoMovieArchetypeBand.metres(2.14, 2.14, TRAMPOLINE_FIG_SOURCE),
  length: AutoMovieArchetypeBand.metres(4.28, 4.28, TRAMPOLINE_FIG_SOURCE),
  margin: AutoMovieArchetypeBand.metres(
    (5.05 - 4.28) / 2,
    (5.05 - 4.28) / 2,
    `${TRAMPOLINE_FIG_SOURCE}: half of what the frame is longer than its bed`,
  ),
};
