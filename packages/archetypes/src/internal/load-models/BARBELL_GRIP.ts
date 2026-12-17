import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/**
 * The hands' spacing: from a clean's grip to a snatch's. An estimate, not
 * read at a source.
 */
export const BARBELL_GRIP: IAutoMovieModelBand = AutoMovieArchetypeBand.metres(
  0.4,
  1.2,
  "an estimate: from a grip a little wider than the shoulders to a snatch grip near the collars",
  true,
);
