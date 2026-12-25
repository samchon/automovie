import type { IAutoMovieModelValue } from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { GATE_SPEEDLANE } from "./GATE_SPEEDLANE";
import { GATE_TRILOCK } from "./GATE_TRILOCK";

export const GATE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGate.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeGate.Dimension, IAutoMovieModelValue>>
    >
  >
> = {
  turnstile: {
    width: AutoMovieArchetypeBand.value("m", 0.178, GATE_TRILOCK),
    height: AutoMovieArchetypeBand.value("m", 0.965, GATE_TRILOCK),
    length: AutoMovieArchetypeBand.value("m", 0.686, GATE_TRILOCK),
    barrier: AutoMovieArchetypeBand.value("m", 0.838, GATE_TRILOCK),
    reach: AutoMovieArchetypeBand.value("m", 0.416, GATE_TRILOCK),
    arm: AutoMovieArchetypeBand.value("m", 0.032, GATE_TRILOCK),
  },
  speedGate: {
    width: AutoMovieArchetypeBand.value("m", 0.106, GATE_SPEEDLANE),
    height: AutoMovieArchetypeBand.value("m", 1.035, GATE_SPEEDLANE),
    length: AutoMovieArchetypeBand.value("m", 1.776, GATE_SPEEDLANE),
    barrier: AutoMovieArchetypeBand.value("m", 0.94, GATE_SPEEDLANE),
  },
};
