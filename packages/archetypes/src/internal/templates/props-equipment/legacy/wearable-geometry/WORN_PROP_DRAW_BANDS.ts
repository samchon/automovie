import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../../primitives/physics/AutoMovieArchetypeUnits";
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
    width: AutoMovieArchetypeDraw.value("m", 0.0352, WORN_CASIO_SOURCE),
    caseLength: AutoMovieArchetypeDraw.value("m", 0.0382, WORN_CASIO_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 0.0085, WORN_CASIO_SOURCE),
    mass: AutoMovieArchetypeDraw.value("kg", 0.021, WORN_CASIO_SOURCE),
  },
  hat: {
    headRound: AutoMovieArchetypeDraw.band("m", 
      21.125 * AutoMovieArchetypeUnits.INCH,
      25.375 * AutoMovieArchetypeUnits.INCH,
      noted(WORN_STETSON_SOURCE, "once round the head"),
    ),
    brim: AutoMovieArchetypeDraw.band("m", 
      2 * AutoMovieArchetypeUnits.INCH,
      3.75 * AutoMovieArchetypeUnits.INCH,
      noted(WORN_STETSON_SOURCE, "the brim on one side of the crown"),
    ),
    height: AutoMovieArchetypeDraw.band("m", 
      3.75 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      WORN_STETSON_SOURCE,
    ),
  },
  spectacles: {
    depth: AutoMovieArchetypeDraw.value("m", 0.15, WORN_RAYBAN_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 0.041, WORN_RAYBAN_SOURCE),
    bridge: AutoMovieArchetypeDraw.value("m", 0.022, WORN_RAYBAN_SOURCE),
  },
  helmet: {},
};
