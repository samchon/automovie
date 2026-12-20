import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import type { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import { THROWERS_BASKETMAKER_SOURCE } from "./THROWERS_BASKETMAKER_SOURCE";
import { THROWERS_FINNEY_SOURCE } from "./THROWERS_FINNEY_SOURCE";

/** The bands of a sling and an atlatl: measured lengths and widths. */
export const THROWERS_BANDS: Readonly<{
  sling: Readonly<
    Partial<Record<AutoMovieArchetypeStageSling.Dimension, IAutoMovieModelBand>>
  >;
  atlatl: Readonly<
    Partial<Record<AutoMovieArchetypeStageAtlatl.Dimension, IAutoMovieModelBand>>
  >;
}> = {
  sling: {
    length: AutoMovieArchetypeBand.metres(1.78, 1.78, THROWERS_FINNEY_SOURCE),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      0.006,
      0.006,
      THROWERS_FINNEY_SOURCE,
    ),
    pouchLength: AutoMovieArchetypeBand.metres(
      0.155,
      0.155,
      THROWERS_FINNEY_SOURCE,
    ),
    pouchWidth: AutoMovieArchetypeBand.metres(
      0.04,
      0.04,
      THROWERS_FINNEY_SOURCE,
    ),
  },
  atlatl: {
    length: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      26 * AutoMovieArchetypeUnits.INCH,
      THROWERS_BASKETMAKER_SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      (11 / 8) * AutoMovieArchetypeUnits.INCH,
      (11 / 8) * AutoMovieArchetypeUnits.INCH,
      `${THROWERS_BASKETMAKER_SOURCE}: the spur end`,
    ),
    spurSetback: AutoMovieArchetypeBand.metres(
      3 * AutoMovieArchetypeUnits.INCH,
      3 * AutoMovieArchetypeUnits.INCH,
      THROWERS_BASKETMAKER_SOURCE,
    ),
    gripSetback: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4 * AutoMovieArchetypeUnits.INCH,
      THROWERS_BASKETMAKER_SOURCE,
    ),
  },
};
