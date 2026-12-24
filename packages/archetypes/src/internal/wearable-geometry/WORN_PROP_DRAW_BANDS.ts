import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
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
  Record<WornPropDrawKind, Readonly<Partial<Record<WornPropDrawDimension, IAutoMovieModelBand>>>>
> = {
  watch: {
    width: AutoMovieArchetypeBand.metres(0.0352, 0.0352, WORN_CASIO_SOURCE),
    caseLength: AutoMovieArchetypeBand.metres(0.0382, 0.0382, WORN_CASIO_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.0085, 0.0085, WORN_CASIO_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.021, 0.021, WORN_CASIO_SOURCE),
  },
  hat: {
    headRound: AutoMovieArchetypeBand.metres(
      21.125 * AutoMovieArchetypeUnits.INCH,
      25.375 * AutoMovieArchetypeUnits.INCH,
      `${WORN_STETSON_SOURCE}: once round the head`,
    ),
    brim: AutoMovieArchetypeBand.metres(
      2 * AutoMovieArchetypeUnits.INCH,
      3.75 * AutoMovieArchetypeUnits.INCH,
      `${WORN_STETSON_SOURCE}: the brim on one side of the crown`,
    ),
    height: AutoMovieArchetypeBand.metres(
      3.75 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      WORN_STETSON_SOURCE,
    ),
  },
  spectacles: {
    depth: AutoMovieArchetypeBand.metres(0.15, 0.15, WORN_RAYBAN_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.041, 0.041, WORN_RAYBAN_SOURCE),
    bridge: AutoMovieArchetypeBand.metres(0.022, 0.022, WORN_RAYBAN_SOURCE),
  },
  helmet: {},
};
