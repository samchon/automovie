import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MICROPHONE_PUBLISHED } from "../microphone/MICROPHONE_PUBLISHED";
import { MICROPHONE_AURAY_SOURCE } from "./MICROPHONE_AURAY_SOURCE";
import { MICROPHONE_HANDHELD_SOURCE } from "./MICROPHONE_HANDHELD_SOURCE";
import { MICROPHONE_ROUND_BASE_SOURCE } from "./MICROPHONE_ROUND_BASE_SOURCE";

const { value, metres } = AutoMovieArchetypeBand;
const { handheld, boomStand, straightStand } = MICROPHONE_PUBLISHED;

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
    length: value("m", handheld.length, MICROPHONE_HANDHELD_SOURCE),
    head: value("m", handheld.head, MICROPHONE_HANDHELD_SOURCE),
    tail: value("m", handheld.tail, MICROPHONE_HANDHELD_SOURCE),
    mass: value("kg", handheld.mass, MICROPHONE_HANDHELD_SOURCE),
  },
  boomStand: {
    minHeight: metres(boomStand.minHeight, 0.919, MICROPHONE_AURAY_SOURCE),
    maxHeight: value("m", boomStand.maxHeight, MICROPHONE_AURAY_SOURCE),
    boom: metres(31 * AutoMovieArchetypeUnits.INCH, boomStand.boom, MICROPHONE_AURAY_SOURCE),
    spread: value("m", boomStand.spread, MICROPHONE_AURAY_SOURCE),
    mass: value("kg", boomStand.mass, MICROPHONE_AURAY_SOURCE),
  },
  straightStand: {
    minHeight: value("m", straightStand.minHeight, MICROPHONE_ROUND_BASE_SOURCE),
    maxHeight: value("m", straightStand.maxHeight, MICROPHONE_ROUND_BASE_SOURCE),
    baseDiameter: value("m", straightStand.baseDiameter, MICROPHONE_ROUND_BASE_SOURCE),
    mass: value("kg", straightStand.mass, MICROPHONE_ROUND_BASE_SOURCE),
  },
  lavalier: {},
  deskStand: {},
};
