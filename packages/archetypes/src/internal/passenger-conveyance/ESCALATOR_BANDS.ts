import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { ESCALATOR_KONE_SOURCE } from "./ESCALATOR_KONE_SOURCE";

/** The drawn dimensions' bands. */
export const ESCALATOR_BANDS: Readonly<
  Record<AutoMovieArchetypeEscalator.Drawn, IAutoMovieModelBand>
> = {
  rise: AutoMovieArchetypeBand.metres(
    2,
    12,
    noted(ESCALATOR_KONE_SOURCE, "Table 5.2 retail, office and airport rises"),
  ),
  width: AutoMovieArchetypeBand.metres(
    0.58,
    1.1,
    noted(ESCALATOR_KONE_SOURCE, "5.3 EN 115-1 step widths"),
  ),
  handrail: AutoMovieArchetypeBand.metres(
    0.9,
    1.1,
    noted(ESCALATOR_KONE_SOURCE, "5.12 balustrade heights"),
  ),
};
