import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { HandToolDrawBands } from "./HandToolDrawBands";
import { PRIMING_WIRE_BANDS } from "./PRIMING_WIRE_BANDS";
import { TOOL_FORK_SOURCE } from "./TOOL_FORK_SOURCE";
import { TOOL_LADLE_SOURCE } from "./TOOL_LADLE_SOURCE";
import { TOOL_SCREWDRIVER_SOURCE } from "./TOOL_SCREWDRIVER_SOURCE";

/** Measurements retained from the named products. */
export const TOOL_BANDS: HandToolDrawBands = {
  hammer: {},
  saw: {},
  screwdriver: {
    length: AutoMovieArchetypeBand.metres(
      8.25 * AutoMovieArchetypeUnits.INCH,
      8.25 * AutoMovieArchetypeUnits.INCH,
      TOOL_SCREWDRIVER_SOURCE,
    ),
    blade: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4 * AutoMovieArchetypeUnits.INCH,
      TOOL_SCREWDRIVER_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4 * AutoMovieArchetypeUnits.OUNCE,
      4 * AutoMovieArchetypeUnits.OUNCE,
      TOOL_SCREWDRIVER_SOURCE,
    ),
  },
  spoon: {},
  fork: {
    length: AutoMovieArchetypeBand.metres(0.19, 0.19, TOOL_FORK_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.045,
      0.045,
      `${TOOL_FORK_SOURCE}: a quarter of the pack`,
    ),
  },
  ladle: {
    length: AutoMovieArchetypeBand.metres(0.32, 0.32, TOOL_LADLE_SOURCE),
    bowl: AutoMovieArchetypeBand.metres(0.09, 0.09, TOOL_LADLE_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.218, 0.218, TOOL_LADLE_SOURCE),
  },
  knife: {},
  primingWire: PRIMING_WIRE_BANDS,
};
