import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { STICK_SIXES_SOURCE } from "./STICK_SIXES_SOURCE";

/** The size of a lacrosse crosse that its rule gives as a range. */
export const LACROSSE_CROSSE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeLacrosseCrosse.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(0.9, 1.1, STICK_SIXES_SOURCE),
};
