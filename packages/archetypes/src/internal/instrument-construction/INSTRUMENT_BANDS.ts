import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_D28_SOURCE } from "./INSTRUMENT_D28_SOURCE";
import { INSTRUMENT_LUTHIER_SOURCE } from "./INSTRUMENT_LUTHIER_SOURCE";
import { INSTRUMENT_SONOR_SOURCE } from "./INSTRUMENT_SONOR_SOURCE";
import { INSTRUMENT_VIOLIN_SOURCE } from "./INSTRUMENT_VIOLIN_SOURCE";

/**
 * The band of each free dimension of `AutoMovieArchetypeInstrument`, by kind.
 */
export const INSTRUMENT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeInstrument.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeInstrument.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  uprightPiano: {},
  guitar: {
    scale: AutoMovieArchetypeBand.metres(
      25.4 * AutoMovieArchetypeUnits.INCH,
      25.4 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    nut: AutoMovieArchetypeBand.metres(
      1.75 * AutoMovieArchetypeUnits.INCH,
      1.75 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    saddle: AutoMovieArchetypeBand.metres(
      (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH,
      (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
  },
  violin: {
    bodyLength: AutoMovieArchetypeBand.metres(
      0.355,
      0.355,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    scale: AutoMovieArchetypeBand.metres(0.327, 0.327, INSTRUMENT_VIOLIN_SOURCE),
    neck: AutoMovieArchetypeBand.metres(0.138, 0.138, INSTRUMENT_VIOLIN_SOURCE),
    upperBout: AutoMovieArchetypeBand.metres(
      0.168,
      0.168,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    waist: AutoMovieArchetypeBand.metres(0.116, 0.116, INSTRUMENT_VIOLIN_SOURCE),
    lowerBout: AutoMovieArchetypeBand.metres(
      0.206,
      0.206,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    rib: AutoMovieArchetypeBand.metres(0.03, 0.03, INSTRUMENT_LUTHIER_SOURCE),
    neckThickness: AutoMovieArchetypeBand.metres(
      0.0195,
      0.0195,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    fingerboard: AutoMovieArchetypeBand.metres(
      0.0245,
      0.0245,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    nutSpacing: AutoMovieArchetypeBand.metres(
      0.0165,
      0.0165,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    bridgeSpacing: AutoMovieArchetypeBand.metres(
      0.034,
      0.034,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    bridgeHeight: AutoMovieArchetypeBand.metres(
      0.033,
      0.033,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
  },
  sideDrum: {
    diameter: AutoMovieArchetypeBand.metres(
      14 * AutoMovieArchetypeUnits.INCH,
      14 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_SONOR_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      AutoMovieArchetypeUnits.FOOT,
      AutoMovieArchetypeUnits.FOOT,
      INSTRUMENT_SONOR_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 6, 6, INSTRUMENT_SONOR_SOURCE),
  },
  bugle: {},
};
