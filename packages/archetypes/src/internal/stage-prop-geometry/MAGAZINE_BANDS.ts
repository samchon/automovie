import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { MAGAZINE_PMAG } from "../stage-mechanisms/MAGAZINE_PMAG";
import { MAGAZINE_STRIKE } from "../stage-mechanisms/MAGAZINE_STRIKE";

/** The band of each magazine's free dimension, by kind. */
export const MAGAZINE_BANDS: Readonly<
  Record<AutoMovieArchetypeMagazine.Kind, Readonly<Partial<Record<AutoMovieArchetypeMagazine.Dimension, IAutoMovieModelBand>>>>
> = {
  pistol: {
    length: AutoMovieArchetypeBand.metres(0.12555, 0.12555, MAGAZINE_STRIKE),
    width: AutoMovieArchetypeBand.metres(0.0285, 0.0285, MAGAZINE_STRIKE),
    depth: AutoMovieArchetypeBand.metres(
      0.04188,
      0.04188,
      `${MAGAZINE_STRIKE}; its 41.88 mm height is taken as front to back, the other two being the length and the double stack's width`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.4 * AutoMovieArchetypeUnits.OUNCE,
      1.4 * AutoMovieArchetypeUnits.OUNCE,
      MAGAZINE_STRIKE,
    ),
  },
  rifle: {
    length: AutoMovieArchetypeBand.metres(
      7.5 * AutoMovieArchetypeUnits.INCH,
      7.5 * AutoMovieArchetypeUnits.INCH,
      MAGAZINE_PMAG,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.87 * AutoMovieArchetypeUnits.INCH,
      0.87 * AutoMovieArchetypeUnits.INCH,
      MAGAZINE_PMAG,
    ),
    depth: AutoMovieArchetypeBand.metres(
      2.6 * AutoMovieArchetypeUnits.INCH,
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
