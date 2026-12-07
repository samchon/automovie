import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLoad } from "../../furniture/AutoMovieArchetypeLoad";
import { LOAD_EURO } from "./LOAD_EURO";
import { LOAD_SACK } from "./LOAD_SACK";

/**
 * Shape and base mass intervals per load kind. Extra contents contribute to
 * body mass separately.
 */
export const LOAD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLoad.Kind,
    Readonly<Record<AutoMovieArchetypeLoad.Dimension, IAutoMovieArchetypeBand>>
  >
> = {
  crate: {
    length: AutoMovieArchetypeBand.metres(0.6, 0.6, LOAD_EURO, true),
    depth: AutoMovieArchetypeBand.metres(0.4, 0.4, LOAD_EURO, true),
    height: AutoMovieArchetypeBand.metres(0.1475, 0.28, LOAD_EURO, true),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.5,
      2.5,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  sack: {
    length: AutoMovieArchetypeBand.metres(0.41, 0.413, LOAD_SACK, true),
    depth: AutoMovieArchetypeBand.metres(0.41, 0.413, LOAD_SACK, true),
    height: AutoMovieArchetypeBand.metres(0.15, 0.15, LOAD_SACK, true),
    mass: AutoMovieArchetypeBand.of("kg", 25, 25, LOAD_SACK, true),
  },
};
