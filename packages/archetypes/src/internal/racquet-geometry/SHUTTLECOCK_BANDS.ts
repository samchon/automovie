import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeShuttlecock } from "../../sport/ball/AutoMovieArchetypeShuttlecock";
import { SHUTTLECOCK_BWF_SOURCE } from "./SHUTTLECOCK_BWF_SOURCE";

/** BWF Law 2.2's shuttlecock dimensions and mass limits. */
export const SHUTTLECOCK_BANDS: Readonly<
  Record<AutoMovieArchetypeShuttlecock.Dimension, IAutoMovieArchetypeBand>
> = {
  corkDiameter: AutoMovieArchetypeBand.metres(
    0.025,
    0.028,
    SHUTTLECOCK_BWF_SOURCE,
  ),
  featherLength: AutoMovieArchetypeBand.metres(
    0.062,
    0.07,
    SHUTTLECOCK_BWF_SOURCE,
  ),
  skirtDiameter: AutoMovieArchetypeBand.metres(
    0.058,
    0.068,
    SHUTTLECOCK_BWF_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 0.00474, 0.0055, SHUTTLECOCK_BWF_SOURCE),
};
