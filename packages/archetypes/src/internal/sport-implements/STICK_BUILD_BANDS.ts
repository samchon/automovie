import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { STICK_FIH_SOURCE } from "./STICK_FIH_SOURCE";
import { STICK_IIHF_SOURCE } from "./STICK_IIHF_SOURCE";
import { STICK_MCC_SOURCE } from "./STICK_MCC_SOURCE";
import { STICK_SIXES_SOURCE } from "./STICK_SIXES_SOURCE";

/**
 * The bands for each stick profile.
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
    length: AutoMovieArchetypeBand.metres(
      1.63,
      1.63,
      `${STICK_IIHF_SOURCE}; the model takes the limit`,
    ),
    head: AutoMovieArchetypeBand.metres(0.05, 0.076, STICK_IIHF_SOURCE),
    reach: AutoMovieArchetypeBand.metres(
      0.32,
      0.32,
      `${STICK_IIHF_SOURCE}; the model takes the limit`,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.03,
      0.03,
      `${STICK_IIHF_SOURCE}; the model takes the limit`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.025,
      0.025,
      `${STICK_IIHF_SOURCE}; the model takes the limit`,
    ),
  },
  fieldHockey: {
    length: AutoMovieArchetypeBand.metres(
      1.05,
      1.05,
      `${STICK_FIH_SOURCE}; the model takes the limit`,
    ),
    head: AutoMovieArchetypeBand.metres(0.1, 0.1, STICK_FIH_SOURCE),
    width: AutoMovieArchetypeBand.metres(
      0.051,
      0.051,
      `${STICK_FIH_SOURCE}; the model takes the ring`,
    ),
  },
  lacrosse: {
    length: AutoMovieArchetypeBand.metres(0.9, 1.1, STICK_SIXES_SOURCE),
    head: AutoMovieArchetypeBand.metres(0.254, 0.254, STICK_SIXES_SOURCE),
    width: AutoMovieArchetypeBand.metres(0.15, 0.15, STICK_SIXES_SOURCE),
  },
  cricketBat: {
    length: AutoMovieArchetypeBand.metres(
      0.9652,
      0.9652,
      `${STICK_MCC_SOURCE}; the model takes the limit`,
    ),
    head: AutoMovieArchetypeBand.metres(
      0.9652 * 0.48,
      0.9652 * 0.48,
      `${STICK_MCC_SOURCE}: the blade the length less the handle's greatest 52%`,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.108,
      0.108,
      `${STICK_MCC_SOURCE}; the model takes the limit`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.067,
      0.067,
      `${STICK_MCC_SOURCE}; the model takes the limit`,
    ),
  },
};
