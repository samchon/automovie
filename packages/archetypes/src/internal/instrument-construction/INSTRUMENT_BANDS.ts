import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { INSTRUMENT_D28_SOURCE } from "./INSTRUMENT_D28_SOURCE";
import { INSTRUMENT_LUTHIER_SOURCE } from "./INSTRUMENT_LUTHIER_SOURCE";
import { INSTRUMENT_SONOR_SOURCE } from "./INSTRUMENT_SONOR_SOURCE";
import { INSTRUMENT_VIOLIN_SOURCE } from "./INSTRUMENT_VIOLIN_SOURCE";
import type { InstrumentDimension } from "./InstrumentDimension";
import type { InstrumentKind } from "./InstrumentKind";

/**
 * The published figures of the instrument families, by kind.
 */
export const INSTRUMENT_BANDS: Readonly<
  Record<
    InstrumentKind,
    Readonly<Partial<Record<InstrumentDimension, IAutoMovieModelValue>>>
  >
> = {
  uprightPiano: {},
  guitar: {
    scale: AutoMovieArchetypeBand.value(
      "m",
      25.4 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    nut: AutoMovieArchetypeBand.value(
      "m",
      1.75 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    saddle: AutoMovieArchetypeBand.value(
      "m",
      (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
  },
  violin: {
    bodyLength: AutoMovieArchetypeBand.value(
      "m",
      0.355,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    scale: AutoMovieArchetypeBand.value("m", 0.327, INSTRUMENT_VIOLIN_SOURCE),
    neck: AutoMovieArchetypeBand.value("m", 0.138, INSTRUMENT_VIOLIN_SOURCE),
    upperBout: AutoMovieArchetypeBand.value(
      "m",
      0.168,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    waist: AutoMovieArchetypeBand.value("m", 0.116, INSTRUMENT_VIOLIN_SOURCE),
    lowerBout: AutoMovieArchetypeBand.value(
      "m",
      0.206,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    rib: AutoMovieArchetypeBand.value("m", 0.03, INSTRUMENT_LUTHIER_SOURCE),
    neckThickness: AutoMovieArchetypeBand.value(
      "m",
      0.0195,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    fingerboard: AutoMovieArchetypeBand.value(
      "m",
      0.0245,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    nutSpacing: AutoMovieArchetypeBand.value(
      "m",
      0.0165,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    bridgeSpacing: AutoMovieArchetypeBand.value(
      "m",
      0.034,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    bridgeHeight: AutoMovieArchetypeBand.value(
      "m",
      0.033,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
  },
  sideDrum: {
    diameter: AutoMovieArchetypeBand.value(
      "m",
      14 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_SONOR_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      AutoMovieArchetypeUnits.FOOT,
      INSTRUMENT_SONOR_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.value("kg", 6, INSTRUMENT_SONOR_SOURCE),
  },
  bugle: {},
};
