import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { RACK_IPF } from "./RACK_IPF";

/** The band of each free dimension, by kind. */
export const RACK_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRack.Kind,
    Readonly<Record<AutoMovieArchetypeRack.Dimension, IAutoMovieModelBand>>
  >
> = {
  squat: {
    height: AutoMovieArchetypeBand.metres(
      1.8,
      2.3,
      "an estimate; no maker's sheet was read",
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      1.1,
      1.2,
      `${RACK_IPF}; the upper end is an estimate inside a barbell's 1.31 m between collars`,
      true,
    ),
    rest: AutoMovieArchetypeBand.metres(1.0, 1.7, RACK_IPF),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      80,
      "an estimate; no maker's sheet was read",
      true,
    ),
  },
};
