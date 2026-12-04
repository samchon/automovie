import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { PLATE } from "./PLATE";

/**
 * The plate's thickness band.
 */
export const thickness: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.metres(0.0015, 0.003, PLATE);
