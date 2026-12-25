import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { MOVING_WALKWAY_KONE_SOURCE } from "./MOVING_WALKWAY_KONE_SOURCE";

/** The dimensions' bands. */
export const MOVING_WALKWAY_BANDS: Readonly<
  Record<Exclude<AutoMovieArchetypeMovingWalkway.Dimension, "mass">, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    10,
    250,
    noted(MOVING_WALKWAY_KONE_SOURCE, "5.8 horizontal autowalk lengths"),
  ),
  width: AutoMovieArchetypeBand.metres(
    1,
    1.4,
    noted(MOVING_WALKWAY_KONE_SOURCE, "5.3 horizontal autowalk pallet widths"),
  ),
  handrail: AutoMovieArchetypeBand.metres(
    0.9,
    1.1,
    noted(MOVING_WALKWAY_KONE_SOURCE, "5.12 balustrade heights"),
  ),
};
