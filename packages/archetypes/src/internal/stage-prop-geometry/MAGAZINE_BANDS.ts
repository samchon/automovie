import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { noted } from "../authored-measures/noted";
import { MAGAZINE_PMAG } from "../stage-mechanisms/MAGAZINE_PMAG";
import { MAGAZINE_STRIKE } from "../stage-mechanisms/MAGAZINE_STRIKE";

/** The band of each magazine's free dimension, by kind. */
export const MAGAZINE_BANDS: Readonly<
  Record<AutoMovieArchetypeMagazine.Kind, Readonly<Partial<Record<AutoMovieArchetypeMagazine.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
> = {
  pistol: {
    length: AutoMovieArchetypeBand.value("m", 0.12555, MAGAZINE_STRIKE),
    width: AutoMovieArchetypeBand.value("m", 0.0285, MAGAZINE_STRIKE),
    depth: AutoMovieArchetypeBand.value(
      "m",
      0.04188,
      noted(
        MAGAZINE_STRIKE,
        "its 41.88 mm height is taken as front to back, the other two being the length and the double stack's width",
      ),
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      1.4 * AutoMovieArchetypeUnits.OUNCE,
      MAGAZINE_STRIKE,
    ),
  },
  rifle: {
    length: AutoMovieArchetypeBand.value(
      "m",
      7.5 * AutoMovieArchetypeUnits.INCH,
      MAGAZINE_PMAG,
    ),
    width: AutoMovieArchetypeBand.value(
      "m",
      0.87 * AutoMovieArchetypeUnits.INCH,
      MAGAZINE_PMAG,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      2.6 * AutoMovieArchetypeUnits.INCH,
      MAGAZINE_PMAG,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      5 * AutoMovieArchetypeUnits.OUNCE,
      0.146,
      MAGAZINE_PMAG,
    ),
  },
};
