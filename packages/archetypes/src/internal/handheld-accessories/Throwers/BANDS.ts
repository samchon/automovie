import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLongTool } from "../../../props/AutoMovieArchetypeLongTool";
import { ThrowersData } from "../ThrowersData";

/**
 * The bands of a sling and an atlatl, each a read figure or a measured
 * spread, the unread masses estimates.
 */
export const BANDS: Readonly<
  Record<
    "sling" | "atlatl",
    Readonly<
      Partial<
        Record<AutoMovieArchetypeLongTool.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  sling: {
    length: AutoMovieArchetypeBand.metres(1.78, 1.78, ThrowersData.FINNEY),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      0.006,
      0.006,
      ThrowersData.FINNEY,
    ),
    pouchLength: AutoMovieArchetypeBand.metres(
      0.155,
      0.155,
      ThrowersData.FINNEY,
    ),
    pouchWidth: AutoMovieArchetypeBand.metres(0.04, 0.04, ThrowersData.FINNEY),
    launchSpeed: AutoMovieArchetypeBand.of(
      "m/s",
      32.1,
      43.3,
      ThrowersData.SKOV,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.05,
      0.1,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: an estimate, no sling's weight being read (searched: Finney 2005, Skov 2013; records-sling-atlatl.md)`,
      true,
    ),
  },
  atlatl: {
    length: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      26 * AutoMovieArchetypeUnits.INCH,
      ThrowersData.BASKETMAKER,
    ),
    width: AutoMovieArchetypeBand.metres(
      (11 / 8) * AutoMovieArchetypeUnits.INCH,
      (11 / 8) * AutoMovieArchetypeUnits.INCH,
      `${ThrowersData.BASKETMAKER}: the spur end`,
    ),
    spurSetback: AutoMovieArchetypeBand.metres(
      3 * AutoMovieArchetypeUnits.INCH,
      3 * AutoMovieArchetypeUnits.INCH,
      ThrowersData.BASKETMAKER,
    ),
    gripSetback: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4 * AutoMovieArchetypeUnits.INCH,
      ThrowersData.BASKETMAKER,
    ),
    launchSpeed: AutoMovieArchetypeBand.of(
      "m/s",
      16.7,
      28.7,
      ThrowersData.PETTIGREW,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1,
      0.3,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: an estimate, no Basketmaker atlatl being weighed (searched: Kidder and Guernsey 1919, Museums Victoria's woomeras; records-sling-atlatl.md)`,
      true,
    ),
  },
};
