import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { noted } from "../authored-measures/noted";
import { HOLSTER_BOX_SOURCE } from "./HOLSTER_BOX_SOURCE";

/**
 * Published ranges of a carrier's dimensions by kind.
 *
 * The author must state a dimension without a range.
 */
export const HOLSTER_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHolster.Dimension, IAutoMovieModelValue>>
    >
  >
> = {
  holster: {},
  scabbard: {},
  sheath: {},
  quiver: {},
  pouch: {
    length: AutoMovieArchetypeBand.value(
      "m",
      0.19558,
      HOLSTER_BOX_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.value(
      "m",
      0.04064,
      HOLSTER_BOX_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      0.14732,
      HOLSTER_BOX_SOURCE,
    ),
    width: AutoMovieArchetypeBand.value(
      "m",
      0.2159,
      noted(HOLSTER_BOX_SOURCE, "the flap's width at its bottom"),
    ),
  },
};
