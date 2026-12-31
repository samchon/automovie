import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeStageAtlatl } from "../../../../templates/props/AutoMovieArchetypeStageAtlatl";
import type { AutoMovieArchetypeStageSling } from "../../../../templates/props/AutoMovieArchetypeStageSling";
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
    length: AutoMovieArchetypeDraw.value("m", 1.78, THROWERS_FINNEY_SOURCE),
    shaftDiameter: AutoMovieArchetypeDraw.value(
      "m",
      0.006,
      THROWERS_FINNEY_SOURCE,
    ),
    pouchLength: AutoMovieArchetypeDraw.value(
      "m",
      0.155,
      THROWERS_FINNEY_SOURCE,
    ),
    pouchWidth: AutoMovieArchetypeDraw.value("m", 0.04, THROWERS_FINNEY_SOURCE),
  },
  atlatl: {
    length: AutoMovieArchetypeDraw.value(
      "m",
      0.6604,
      THROWERS_BASKETMAKER_SOURCE,
    ),
    width: AutoMovieArchetypeDraw.value(
      "m",
      0.034925,
      noted(THROWERS_BASKETMAKER_SOURCE, "the spur end"),
    ),
    spurSetback: AutoMovieArchetypeDraw.value(
      "m",
      0.0762,
      THROWERS_BASKETMAKER_SOURCE,
    ),
    gripSetback: AutoMovieArchetypeDraw.value(
      "m",
      0.1016,
      THROWERS_BASKETMAKER_SOURCE,
    ),
  },
};
