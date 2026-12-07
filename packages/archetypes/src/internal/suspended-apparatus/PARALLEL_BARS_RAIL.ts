import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A rail's thickness: the norm's oval rail is about 4 cm wide and 5 cm high,
 * read from descriptions of the apparatus and not from the norm's text.
 */
export const PARALLEL_BARS_RAIL: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.04,
  0.05,
  "the rail's oval section, about 4 cm by 5 cm, as the apparatus is commonly described; the norm's text was not read for it",
  true,
);
