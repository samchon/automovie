import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { LADDER_OSHA } from "./LADDER_OSHA";

/** The band both kinds share. */
const SHARED: Readonly<Record<"spacing", IAutoMovieModelBand>> = {
  spacing: AutoMovieArchetypeBand.metres(
    0.25,
    0.36,
    noted(LADDER_OSHA, "(b)(2), rungs 10 to 14 in (25 to 36 cm) apart"),
  ),
};

/** The published rung spacing by ladder kind. */
export const LADDER_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLadder.Kind,
    Readonly<Record<"spacing", IAutoMovieModelBand>>
  >
> = {
  fixed: SHARED,
  leaning: SHARED,
};
