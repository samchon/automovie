import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHighChair } from "../../furniture/AutoMovieArchetypeHighChair";
import { HIGH_CHAIR_ANTILOP } from "./HIGH_CHAIR_ANTILOP";

/**
 * Recorded ANTILOP footprint and seat geometry with a provisional empty mass
 * interval.
 */
export const HIGH_CHAIR_BANDS: Readonly<Record<AutoMovieArchetypeHighChair.Dimension, IAutoMovieArchetypeBand>> = {
  width: AutoMovieArchetypeBand.metres(0.56, 0.56, HIGH_CHAIR_ANTILOP),
  depth: AutoMovieArchetypeBand.metres(0.59, 0.59, HIGH_CHAIR_ANTILOP),
  height: AutoMovieArchetypeBand.metres(0.9, 0.9, HIGH_CHAIR_ANTILOP),
  seatHeight: AutoMovieArchetypeBand.metres(0.54, 0.54, HIGH_CHAIR_ANTILOP),
  seatWidth: AutoMovieArchetypeBand.metres(0.25, 0.25, HIGH_CHAIR_ANTILOP),
  seatDepth: AutoMovieArchetypeBand.metres(0.22, 0.22, HIGH_CHAIR_ANTILOP),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    2.5,
    4,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
