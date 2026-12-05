import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLariat } from "../../sport/AutoMovieArchetypeLariat";
import { AutoMovieArchetypeLariatData } from "./AutoMovieArchetypeLariatData";

/*
 * The recipe values AutoMovieArchetypeLariat publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Rods a circle of rope is drawn with. */
const SEGMENTS: number = 16;

/** The hondo's length along the rope, metres: an estimate. */
const HONDO: number = 0.06;

/** The coil's radius, metres: an estimate, a hand's coils. */
const COIL: number = 0.18;

/** Each dimension's unit. */
const UNITS: Readonly<
  Record<
    AutoMovieArchetypeLariat.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  loop: "m",
  spoke: "m",
  mass: "kg",
};

/** The band of each free dimension. */
const BANDS: Readonly<
  Record<AutoMovieArchetypeLariat.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    30 * AutoMovieArchetypeUnits.FOOT,
    35 * AutoMovieArchetypeUnits.FOOT,
    `ranch ropes are commonly sold 30 to 35 ft; ${AutoMovieArchetypeLariatData.UNREAD}`,
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    (5 / 16) * AutoMovieArchetypeUnits.INCH,
    (3 / 8) * AutoMovieArchetypeUnits.INCH,
    `ranch ropes 5/16 to 3/8 in; ${AutoMovieArchetypeLariatData.UNREAD}`,
    true,
  ),
  loop: AutoMovieArchetypeBand.metres(
    1.2,
    2.2,
    AutoMovieArchetypeLariatData.UNREAD,
    true,
  ),
  spoke: AutoMovieArchetypeBand.metres(
    0.9,
    1.5,
    AutoMovieArchetypeLariatData.UNREAD,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.6,
    1.2,
    AutoMovieArchetypeLariatData.UNREAD,
    true,
  ),
};

export const LariatRecipe = {
  SEGMENTS,
  HONDO,
  COIL,
  UNITS,
  BANDS,
} as const;
