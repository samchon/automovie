import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSurfboard } from "../../sport/AutoMovieArchetypeSurfboard";

/*
 * The recipe values AutoMovieArchetypeSurfboard publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace SurfboardRecipe {
  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeSurfboard.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    width: "m",
    thickness: "m",
    mass: "kg",
  };

  /*
   * Each board's figures, metres, the default first: Lost Driver 2.0 size
   * chart, 5'10 x 18.75 x 2.36 in, 6'0 x 19.18 x 2.40 in, 6'2 x 19.50 x 2.50 in
   * (https://lostsurfboards.com/surfboards/driver/).
   */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeSurfboard.Model,
      Readonly<Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>>
    >
  > = {
    "5'10": {
      length: 70 * AutoMovieArchetypeUnits.INCH,
      width: 18.75 * AutoMovieArchetypeUnits.INCH,
      thickness: 2.36 * AutoMovieArchetypeUnits.INCH,
    },
    "6'0": {
      length: 72 * AutoMovieArchetypeUnits.INCH,
      width: 19.18 * AutoMovieArchetypeUnits.INCH,
      thickness: 2.4 * AutoMovieArchetypeUnits.INCH,
    },
    "6'2": {
      length: 74 * AutoMovieArchetypeUnits.INCH,
      width: 19.5 * AutoMovieArchetypeUnits.INCH,
      thickness: 2.5 * AutoMovieArchetypeUnits.INCH,
    },
  };

  /* The band of the free dimension. */
  export const BANDS: Readonly<Record<"mass", IAutoMovieArchetypeBand>> = {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      2.5,
      3.5,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
