import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeStylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";
import { STYLUS_SIZE_SOURCE } from "./STYLUS_SIZE_SOURCE";
import { STYLUS_TRAVEL_SOURCE } from "./STYLUS_TRAVEL_SOURCE";

/** Measured ranges a seed draws from. */
export const STYLUS_BANDS: Readonly<
  Record<AutoMovieArchetypeStylus.Drawn, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(0.145, 0.155, STYLUS_SIZE_SOURCE),
  diameter: AutoMovieArchetypeBand.metres(0.0095, 0.015, STYLUS_SIZE_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 0.015, 0.02, STYLUS_SIZE_SOURCE),
  buttonTravel: AutoMovieArchetypeBand.metres(
    0.00015,
    0.00045,
    STYLUS_TRAVEL_SOURCE,
  ),
};
