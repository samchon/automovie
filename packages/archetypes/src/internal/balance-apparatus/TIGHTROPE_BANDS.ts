import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";

/** The band of each free dimension. */
export const TIGHTROPE_BANDS: Readonly<
  Record<AutoMovieArchetypeTightrope.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.3,
    3,
    "an estimate: from a park slackline to a circus low wire; no rigging sheet was read",
    true,
  ),
  span: AutoMovieArchetypeBand.metres(
    3,
    30,
    "an estimate: a training wire to a long slackline; no rigging sheet was read",
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.012,
    0.025,
    "an estimate: a walking cable's thickness, or a flat line's width; no rigging sheet was read",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    20,
    200,
    "an estimate, posts included",
    true,
  ),
};
