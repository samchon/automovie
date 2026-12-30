import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import type { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import { noted } from "../authored-measures/noted";
import { THROWERS_BASKETMAKER_SOURCE } from "./THROWERS_BASKETMAKER_SOURCE";
import { THROWERS_FINNEY_SOURCE } from "./THROWERS_FINNEY_SOURCE";

/** The bands of a sling and an atlatl: measured lengths and widths. */
export const THROWERS_BANDS: Readonly<{
  sling: Readonly<
    Partial<Record<AutoMovieArchetypeStageSling.Dimension, IAutoMovieModelValue>>
  >;
  atlatl: Readonly<
    Partial<Record<AutoMovieArchetypeStageAtlatl.Dimension, IAutoMovieModelValue>>
  >;
}> = {
  sling: {
    length: AutoMovieArchetypeBand.value("m", 1.78, THROWERS_FINNEY_SOURCE),
    shaftDiameter: AutoMovieArchetypeBand.value(
      "m",
      0.006,
      THROWERS_FINNEY_SOURCE,
    ),
    pouchLength: AutoMovieArchetypeBand.value(
      "m",
      0.155,
      THROWERS_FINNEY_SOURCE,
    ),
    pouchWidth: AutoMovieArchetypeBand.value("m", 0.04, THROWERS_FINNEY_SOURCE),
  },
  atlatl: {
    length: AutoMovieArchetypeBand.value(
      "m",
      0.6604,
      THROWERS_BASKETMAKER_SOURCE,
    ),
    width: AutoMovieArchetypeBand.value(
      "m",
      0.034925,
      noted(THROWERS_BASKETMAKER_SOURCE, "the spur end"),
    ),
    spurSetback: AutoMovieArchetypeBand.value(
      "m",
      0.0762,
      THROWERS_BASKETMAKER_SOURCE,
    ),
    gripSetback: AutoMovieArchetypeBand.value(
      "m",
      0.1016,
      THROWERS_BASKETMAKER_SOURCE,
    ),
  },
};
