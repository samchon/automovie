import type { AutoMovieArchetypeGate } from "../../architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { GATE_SPEEDLANE } from "./GATE_SPEEDLANE";
import { GATE_TRILOCK } from "./GATE_TRILOCK";

/**
 * Free dimensions by gate kind. The lane width comes from the catalogue
 * selection.
 */
export const GATE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGate.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeGate.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  turnstile: {
    width: AutoMovieArchetypeBand.metres(0.178, 0.178, GATE_TRILOCK),
    height: AutoMovieArchetypeBand.metres(0.965, 0.965, GATE_TRILOCK),
    length: AutoMovieArchetypeBand.metres(0.686, 0.686, GATE_TRILOCK),
    barrier: AutoMovieArchetypeBand.metres(0.838, 0.838, GATE_TRILOCK),
    reach: AutoMovieArchetypeBand.metres(0.416, 0.416, GATE_TRILOCK),
    arm: AutoMovieArchetypeBand.metres(0.032, 0.032, GATE_TRILOCK),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      60,
      100,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  speedGate: {
    width: AutoMovieArchetypeBand.metres(0.106, 0.106, GATE_SPEEDLANE),
    height: AutoMovieArchetypeBand.metres(1.035, 1.035, GATE_SPEEDLANE),
    length: AutoMovieArchetypeBand.metres(1.776, 1.776, GATE_SPEEDLANE),
    barrier: AutoMovieArchetypeBand.metres(0.94, 0.94, GATE_SPEEDLANE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      150,
      250,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
