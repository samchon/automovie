import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { BAR_ADA } from "./BAR_ADA";
import { BAR_FIG } from "./BAR_FIG";

/** The cited band of each free dimension, by kind. */
export const BAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBar.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBar.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  high: {
    height: AutoMovieArchetypeBand.metres(
      2.8,
      2.9,
      noted(BAR_FIG, "upper edge 280 cm from the floor, adjustable to 290 cm"),
    ),
    diameter: AutoMovieArchetypeBand.value(
      "m",
      0.028,
      noted(BAR_FIG, "diameter 2.8 cm"),
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      2.4,
      noted(BAR_FIG, "240 cm between the attachments"),
    ),
  },
  grab: {
    height: AutoMovieArchetypeBand.metres(
      0.84,
      0.915,
      noted(
        BAR_ADA,
        "609.4, top of the gripping surface 33 to 36 in (840 to 915 mm) above the floor",
      ),
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.051,
      noted(BAR_ADA, "609.2.1, circular section 1-1/4 to 2 in (32 to 51 mm)"),
    ),
  },
  rail: {
    height: AutoMovieArchetypeBand.metres(
      0.865,
      0.965,
      noted(
        BAR_ADA,
        "505.4, top of the gripping surface 34 to 38 in (865 to 965 mm) above the walking surface",
      ),
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.051,
      noted(BAR_ADA, "505.7.1, circular section 1-1/4 to 2 in (32 to 51 mm)"),
    ),
  },
};
