import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStillRings } from "../../gym/AutoMovieArchetypeStillRings";
import { STILL_RINGS_NORMS_SOURCE } from "./STILL_RINGS_NORMS_SOURCE";

/** The still rings' official dimensional bands and a provisional mass for the coarse frame. */
export const STILL_RINGS_BANDS: Readonly<
  Record<AutoMovieArchetypeStillRings.Dimension, IAutoMovieArchetypeBand>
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
  mass: AutoMovieArchetypeBand.of(
    "kg",
    135,
    159,
    "Provisional model mass. SPIETH lists a 160 kg shipping weight (https://www.spieth-gymnastics.com/ring-frame-berlin/1384034).",
    true,
  ),
};
