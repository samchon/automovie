import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCleaning } from "../../props/AutoMovieArchetypeCleaning";
import { CLEANING_CLOTH_SOURCE } from "./CLEANING_CLOTH_SOURCE";
import { CLEANING_SPONGE_SOURCE } from "./CLEANING_SPONGE_SOURCE";

/** The band of each free dimension, by kind. */
export const CLEANING_BANDS: Readonly<
  Record<
    AutoMovieArchetypeCleaning.Kind,
    Readonly<Record<AutoMovieArchetypeCleaning.Dimension, IAutoMovieArchetypeBand>>
  >
> = {
  cloth: {
    width: AutoMovieArchetypeBand.metres(
      0.15875,
      0.16,
      `${CLEANING_CLOTH_SOURCE}: folded in four`,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.15875,
      0.16,
      `${CLEANING_CLOTH_SOURCE}: folded in four`,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.012,
      0.012,
      `${CLEANING_CLOTH_SOURCE}: four layers`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.019,
      0.019,
      CLEANING_CLOTH_SOURCE,
    ),
  },
  sponge: {
    width: AutoMovieArchetypeBand.metres(
      2.6 * AutoMovieArchetypeUnits.INCH,
      2.6 * AutoMovieArchetypeUnits.INCH,
      CLEANING_SPONGE_SOURCE,
    ),
    length: AutoMovieArchetypeBand.metres(
      4.4 * AutoMovieArchetypeUnits.INCH,
      4.4 * AutoMovieArchetypeUnits.INCH,
      CLEANING_SPONGE_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.6 * AutoMovieArchetypeUnits.INCH,
      0.7 * AutoMovieArchetypeUnits.INCH,
      CLEANING_SPONGE_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.005,
      0.02,
      "the sponge's weight: the listings read do not give it",
      true,
    ),
  },
};
