import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { KERB_HB2 } from "./KERB_HB2";
import { KERB_IRC } from "./KERB_IRC";
import { KERB_UPSTAND } from "./KERB_UPSTAND";

/** The published range of each dimension the author leaves out, by kind. */
export const KERB_BANDS: Readonly<
  Record<
    AutoMovieArchetypeKerb.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeKerb.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  kerb: {
    height: AutoMovieArchetypeBand.metres(0.1, 0.15, KERB_UPSTAND),
    unitHeight: AutoMovieArchetypeBand.value(
      "m",
      0.255,
      noted(KERB_HB2, "the bedded part included"),
    ),
    depth: AutoMovieArchetypeBand.value("m", 0.125, KERB_HB2),
    length: AutoMovieArchetypeBand.value("m", 0.915, KERB_HB2),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      72,
      noted(KERB_HB2, "whole unit including the bedded part"),
    ),
  },
  step: {
    height: AutoMovieArchetypeBand.value(
      "m",
      0.196,
      noted(KERB_IRC, "the riser's limit, which the model takes"),
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      0.254,
      noted(KERB_IRC, "the tread's limit, which the model takes"),
    ),
  },
};
