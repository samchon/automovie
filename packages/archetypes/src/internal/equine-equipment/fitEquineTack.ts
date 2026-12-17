import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/** State a length measured on the animal the tack is fitted to. */
export function fitEquineTack(metres: number): IAutoMovieModelBand {
  return AutoMovieArchetypeBand.metres(
    metres,
    metres,
    "measured on the animal it is fitted to",
  );
}
