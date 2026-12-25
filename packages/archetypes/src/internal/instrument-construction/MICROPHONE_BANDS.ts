import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MICROPHONE_AURAY_SOURCE } from "./MICROPHONE_AURAY_SOURCE";
import { MICROPHONE_HANDHELD_SOURCE } from "./MICROPHONE_HANDHELD_SOURCE";
import { MICROPHONE_ROUND_BASE_SOURCE } from "./MICROPHONE_ROUND_BASE_SOURCE";

/** The band of each free microphone dimension, by kind. */
export const MICROPHONE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMicrophone.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeMicrophone.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>
      >
    >
  >
> = {
  handheld: {
    length: AutoMovieArchetypeBand.value(
      "m",
      0.1805,
      MICROPHONE_HANDHELD_SOURCE,
    ),
    head: AutoMovieArchetypeBand.value(
      "m",
      0.0492,
      MICROPHONE_HANDHELD_SOURCE,
    ),
    tail: AutoMovieArchetypeBand.value(
      "m",
      0.02508,
      MICROPHONE_HANDHELD_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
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
    maxHeight: AutoMovieArchetypeBand.value("m", 1.6, MICROPHONE_AURAY_SOURCE),
    boom: AutoMovieArchetypeBand.metres(
      31 * AutoMovieArchetypeUnits.INCH,
      0.8,
      MICROPHONE_AURAY_SOURCE,
    ),
    spread: AutoMovieArchetypeBand.value("m", 0.65, MICROPHONE_AURAY_SOURCE),
    mass: AutoMovieArchetypeBand.value("kg", 2, MICROPHONE_AURAY_SOURCE),
  },
  straightStand: {
    minHeight: AutoMovieArchetypeBand.value(
      "m",
      0.87,
      MICROPHONE_ROUND_BASE_SOURCE,
    ),
    maxHeight: AutoMovieArchetypeBand.value(
      "m",
      1.575,
      MICROPHONE_ROUND_BASE_SOURCE,
    ),
    baseDiameter: AutoMovieArchetypeBand.value(
      "m",
      0.25,
      MICROPHONE_ROUND_BASE_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      3.6,
      MICROPHONE_ROUND_BASE_SOURCE,
    ),
  },
  lavalier: {},
  deskStand: {},
};
