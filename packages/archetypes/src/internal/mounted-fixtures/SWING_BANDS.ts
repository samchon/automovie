import type { AutoMovieArchetypeSwing } from "../../architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { PLAYGROUND_ESTIMATE_SOURCE } from "../playground-mechanisms/PLAYGROUND_ESTIMATE_SOURCE";
import { SWING_EN1176_SOURCE } from "../playground-mechanisms/SWING_EN1176_SOURCE";

/** The dimensions' bands. */
export const SWING_BANDS: Readonly<Record<AutoMovieArchetypeSwing.Dimension, IAutoMovieArchetypeBand>> = {
  pivot: AutoMovieArchetypeBand.metres(2, 2.6, PLAYGROUND_ESTIMATE_SOURCE, true),
  clearance: AutoMovieArchetypeBand.metres(0.35, 0.45, SWING_EN1176_SOURCE, true),
  seatWidth: AutoMovieArchetypeBand.metres(0.28, 0.5, PLAYGROUND_ESTIMATE_SOURCE, true),
  seatDepth: AutoMovieArchetypeBand.metres(0.15, 0.22, PLAYGROUND_ESTIMATE_SOURCE, true),
  // Where a seated rider holds the chains: from just over the thighs to an
  // adult's seated overhead reach.
  grip: AutoMovieArchetypeBand.metres(0.3, 1.2, PLAYGROUND_ESTIMATE_SOURCE, true),
  mass: AutoMovieArchetypeBand.of("kg", 60, 150, PLAYGROUND_ESTIMATE_SOURCE, true),
};
