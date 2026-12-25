import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";

/**
 * BWF Laws of Badminton, §2.2, feathered shuttle.
 */
const SHUTTLECOCK_BWF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "BWF Laws of Badminton, 26 April 2025, 2.2",
  address: "https://badminton.dk/wp-content/uploads/2025/11/Section-4.1-Laws-of-Badminton-26-April-2025-V5.0-1-.pdf",
};

/** BWF Law 2.2's shuttlecock dimensions and mass limits. */
export const SHUTTLECOCK_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeShuttlecock.Dimension, IAutoMovieModelBand>>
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
