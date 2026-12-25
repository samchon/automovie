import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { WORN_CASIO_SOURCE } from "./WORN_CASIO_SOURCE";
import { WORN_RAYBAN_SOURCE } from "./WORN_RAYBAN_SOURCE";
import { WORN_STETSON_SOURCE } from "./WORN_STETSON_SOURCE";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

/**
 * Ranges for the watch case and strap, hat brim and crown, spectacle frame
 * and temples, and helmet shell. Each kind also records its mass.
 */
export const WORN_PROP_DRAW_BANDS: Readonly<
  Record<WornPropDrawKind, Readonly<Partial<Record<WornPropDrawDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
> = {
  watch: {
    width: AutoMovieArchetypeBand.value("m", 0.0352, WORN_CASIO_SOURCE),
    caseLength: AutoMovieArchetypeBand.value("m", 0.0382, WORN_CASIO_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 0.0085, WORN_CASIO_SOURCE),
    mass: AutoMovieArchetypeBand.value("kg", 0.021, WORN_CASIO_SOURCE),
  },
  hat: {
    headRound: AutoMovieArchetypeBand.metres(
      21.125 * AutoMovieArchetypeUnits.INCH,
      25.375 * AutoMovieArchetypeUnits.INCH,
      noted(WORN_STETSON_SOURCE, "once round the head"),
    ),
    brim: AutoMovieArchetypeBand.metres(
      2 * AutoMovieArchetypeUnits.INCH,
      3.75 * AutoMovieArchetypeUnits.INCH,
      noted(WORN_STETSON_SOURCE, "the brim on one side of the crown"),
    ),
    height: AutoMovieArchetypeBand.metres(
      3.75 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      WORN_STETSON_SOURCE,
    ),
  },
  spectacles: {
    depth: AutoMovieArchetypeBand.value("m", 0.15, WORN_RAYBAN_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 0.041, WORN_RAYBAN_SOURCE),
    bridge: AutoMovieArchetypeBand.value("m", 0.022, WORN_RAYBAN_SOURCE),
  },
  helmet: {},
};
