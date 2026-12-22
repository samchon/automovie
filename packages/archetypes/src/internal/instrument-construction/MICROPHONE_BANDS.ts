import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MICROPHONE_AURAY_SOURCE } from "./MICROPHONE_AURAY_SOURCE";
import { MICROPHONE_HANDHELD_SOURCE } from "./MICROPHONE_HANDHELD_SOURCE";

/** The band of each free microphone dimension, by kind. */
export const MICROPHONE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMicrophone.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeMicrophone.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  handheld: {
    length: AutoMovieArchetypeBand.metres(
      0.1805,
      0.1805,
      MICROPHONE_HANDHELD_SOURCE,
    ),
    head: AutoMovieArchetypeBand.metres(
      0.0492,
      0.0492,
      MICROPHONE_HANDHELD_SOURCE,
    ),
    tail: AutoMovieArchetypeBand.metres(
      0.02508,
      0.02508,
      MICROPHONE_HANDHELD_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.33,
      0.33,
      MICROPHONE_HANDHELD_SOURCE,
    ),
  },
  boomStand: {
    minHeight: AutoMovieArchetypeBand.metres(
      0.914,
      0.919,
      MICROPHONE_AURAY_SOURCE,
    ),
    maxHeight: AutoMovieArchetypeBand.metres(1.6, 1.6, MICROPHONE_AURAY_SOURCE),
    boom: AutoMovieArchetypeBand.metres(
      31 * AutoMovieArchetypeUnits.INCH,
      0.8,
      MICROPHONE_AURAY_SOURCE,
    ),
    spread: AutoMovieArchetypeBand.metres(0.65, 0.65, MICROPHONE_AURAY_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 2, 2, MICROPHONE_AURAY_SOURCE),
  },
  lavalier: {},
  deskStand: {},
};
