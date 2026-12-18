import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";

/** The band of each free dimension. */
export const PELL_BANDS: Readonly<
  Record<AutoMovieArchetypePell.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    1.83,
    1.83,
    "a post standing six feet above the ground, Vegetius, De Re Militari I.11, recalled and not read at a source",
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.15,
    0.25,
    "a post about as thick as a man's trunk is wide, not read at a source",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    23,
    63,
    "an oak post of these sizes at about 700 kg per cubic metre, not read at a source",
    true,
  ),
};
