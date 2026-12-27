import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { together } from "../authored-measures/together";
import { STAIRS_ADA } from "./STAIRS_ADA";
import { STAIRS_IBC } from "./STAIRS_IBC";

export const STAIRS_BANDS: Readonly<
  Record<"riser" | "railHeight" | "railDiameter", IAutoMovieModelBand>
> = {
  riser: AutoMovieArchetypeBand.metres(
    0.102,
    0.178,
    together(
      noted(STAIRS_IBC, "1011.5.2, risers 4 to 7 in (102 to 178 mm)"),
      noted(STAIRS_ADA, "504.2"),
    ),
  ),
  railHeight: AutoMovieArchetypeBand.metres(
    0.865,
    0.965,
    together(
      noted(
        STAIRS_ADA,
        "505.4, gripping surface 34 to 38 in (865 to 965 mm) above the nosings",
      ),
      noted(STAIRS_IBC, "1014.2"),
    ),
  ),
  railDiameter: AutoMovieArchetypeBand.metres(
    0.032,
    0.051,
    noted(
      STAIRS_ADA,
      "505.7.1, circular gripping surface 1-1/4 to 2 in (32 to 51 mm)",
    ),
  ),
};
