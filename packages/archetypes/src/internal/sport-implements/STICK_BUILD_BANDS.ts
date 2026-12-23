import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { STICK_IIHF_SOURCE } from "./STICK_IIHF_SOURCE";
import { STICK_SIXES_SOURCE } from "./STICK_SIXES_SOURCE";

/**
 * The sizes a rule gives as a range, by stick. A size a rule only bounds, or
 * none states, stands in `STICK_REFERENCE`.
 */
export const STICK_BUILD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeStick.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  iceHockey: {
    head: AutoMovieArchetypeBand.metres(0.05, 0.076, STICK_IIHF_SOURCE),
  },
  fieldHockey: {},
  lacrosse: {
    length: AutoMovieArchetypeBand.metres(0.9, 1.1, STICK_SIXES_SOURCE),
  },
  cricketBat: {},
};
