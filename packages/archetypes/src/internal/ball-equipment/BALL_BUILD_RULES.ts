import type { IAutoMovieModelLimit } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { noted } from "../authored-measures/noted";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { BALL_BUILD_USBC_SOURCE } from "./BALL_BUILD_USBC_SOURCE";

/**
 * The R&A Rules of Equipment, Part 4.
 */
const BALL_BUILD_RANDA_SOURCE: string = "R&A Rules of Equipment, Part 4, 4.2 and 4.3 (https://www.randa.org/roe/the-rules-of-equipment/part-4-conformance-of-balls)";

type Dimension = AutoMovieArchetypeBall.Dimension;

/**
 * The sizes a rule bounds on one side only. No value is drawn from them: a ball
 * holds its figure of `BALL_BUILD_REFERENCE` or its author's within the bound.
 */
export const BALL_BUILD_RULES: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBall.Kind,
      Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>
    >
  >
> = {
  golf: {
    diameter: ruleLimit(
      "m", 0.04267, null,
      `${BALL_BUILD_RANDA_SOURCE}: not less than 1.680 in (42.67 mm) across`,
    ),
    mass: {
      ...ruleLimit<Dimension>("kg", 0, 0.04593, `${BALL_BUILD_RANDA_SOURCE}: at most 1.620 oz (45.93 g)`),
      open: "minimum",
    },
  },
  bowling: {
    mass: {
      ...ruleLimit<Dimension>(
        "kg", 0, 16 * AutoMovieArchetypeUnits.POUND,
        noted(BALL_BUILD_USBC_SOURCE, "not exceeding 16.00 lb, with no minimum"),
      ),
      open: "minimum",
    },
  },
};
