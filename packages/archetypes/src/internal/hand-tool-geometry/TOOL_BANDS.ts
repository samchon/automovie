import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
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
    length: AutoMovieArchetypeBand.value(
      "m",
      8.25 * AutoMovieArchetypeUnits.INCH,
      TOOL_SCREWDRIVER_SOURCE,
    ),
    blade: AutoMovieArchetypeBand.value(
      "m",
      4 * AutoMovieArchetypeUnits.INCH,
      TOOL_SCREWDRIVER_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      4 * AutoMovieArchetypeUnits.OUNCE,
      TOOL_SCREWDRIVER_SOURCE,
    ),
  },
  spoon: {},
  fork: {
    length: AutoMovieArchetypeBand.value("m", 0.19, TOOL_FORK_SOURCE),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      0.045,
      noted(TOOL_FORK_SOURCE, "a quarter of the pack"),
    ),
  },
  ladle: {
    length: AutoMovieArchetypeBand.value("m", 0.32, TOOL_LADLE_SOURCE),
    bowl: AutoMovieArchetypeBand.value("m", 0.09, TOOL_LADLE_SOURCE),
    mass: AutoMovieArchetypeBand.value("kg", 0.218, TOOL_LADLE_SOURCE),
  },
  knife: {},
  primingWire: PRIMING_WIRE_BANDS,
};
