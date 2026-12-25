import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";

/**
 * World Gymnastics apparatus norms for the rings, MAG 3.
 */
const STILL_RINGS_NORMS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Gymnastics Apparatus Norms, MAG 3 §2",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf",
};

/** The still rings' official dimensional bands. */
export const STILL_RINGS_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeStillRings.Dimension, IAutoMovieModelBand>>
> = {
  opening: AutoMovieArchetypeBand.metres(0.179, 0.181, STILL_RINGS_NORMS_SOURCE),
  diameter: AutoMovieArchetypeBand.metres(
    0.027,
    0.029,
    STILL_RINGS_NORMS_SOURCE,
  ),
  innerHeight: AutoMovieArchetypeBand.metres(
    2.895,
    2.905,
    STILL_RINGS_NORMS_SOURCE,
  ),
  // Retain the official pivot-height tolerance for every permitted inner height.
  suspension: AutoMovieArchetypeBand.metres(
    2.995,
    3.005,
    STILL_RINGS_NORMS_SOURCE,
  ),
  spacing: AutoMovieArchetypeBand.metres(0.495, 0.505, STILL_RINGS_NORMS_SOURCE),
  strapLength: AutoMovieArchetypeBand.metres(
    0.69,
    0.71,
    STILL_RINGS_NORMS_SOURCE,
  ),
  strapWidth: AutoMovieArchetypeBand.metres(
    0.03,
    0.05,
    STILL_RINGS_NORMS_SOURCE,
  ),
};
