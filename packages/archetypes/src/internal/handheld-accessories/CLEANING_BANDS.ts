import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { noted } from "../authored-measures/noted";
import { CLEANING_CLOTH_SOURCE } from "./CLEANING_CLOTH_SOURCE";
import { CLEANING_SPONGE_SOURCE } from "./CLEANING_SPONGE_SOURCE";

/** The band of each free dimension, by kind. */
export const CLEANING_BANDS = {
  cloth: {
    width: AutoMovieArchetypeBand.metres(
      0.15875,
      0.16,
      noted(CLEANING_CLOTH_SOURCE, "folded in four"),
    ),
    length: AutoMovieArchetypeBand.metres(
      0.15875,
      0.16,
      noted(CLEANING_CLOTH_SOURCE, "folded in four"),
    ),
    thickness: AutoMovieArchetypeBand.value(
      "m",
      0.012,
      noted(CLEANING_CLOTH_SOURCE, "four layers"),
    ),
    mass: AutoMovieArchetypeBand.value("kg", 0.019, CLEANING_CLOTH_SOURCE),
  },
  sponge: {
    width: AutoMovieArchetypeBand.value(
      "m",
      2.6 * AutoMovieArchetypeUnits.INCH,
      CLEANING_SPONGE_SOURCE,
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      4.4 * AutoMovieArchetypeUnits.INCH,
      CLEANING_SPONGE_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.6 * AutoMovieArchetypeUnits.INCH,
      0.7 * AutoMovieArchetypeUnits.INCH,
      CLEANING_SPONGE_SOURCE,
    ),
  },
} satisfies Readonly<
  Record<
    AutoMovieArchetypeCleaning.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeCleaning.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
>;
