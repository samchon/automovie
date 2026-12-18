import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { LANDING_MAT_HIGH_SOURCE } from "../track-apparatus/LANDING_MAT_HIGH_SOURCE";
import { LANDING_MAT_POLE_SOURCE } from "../track-apparatus/LANDING_MAT_POLE_SOURCE";

/** The band of each free landing mat dimension, by kind. */
export const LANDING_MAT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLandingMat.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeLandingMat.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  highJump: {
    length: AutoMovieArchetypeBand.metres(4, 4, LANDING_MAT_HIGH_SOURCE),
    width: AutoMovieArchetypeBand.metres(6, 6, LANDING_MAT_HIGH_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.7, 0.7, LANDING_MAT_HIGH_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      250,
      400,
      "an estimate of a foam bed of that size with its cover; no maker's figure was read",
      true,
    ),
  },
  poleVault: {
    width: AutoMovieArchetypeBand.metres(6, 6, LANDING_MAT_POLE_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.8, 0.8, LANDING_MAT_POLE_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      450,
      700,
      "an estimate of a foam bed of that size with its cover; no maker's figure was read",
      true,
    ),
  },
};
