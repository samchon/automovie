import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { HANDHOLD_CFR } from "./HANDHOLD_CFR";
import { HANDHOLD_DULUTH } from "./HANDHOLD_DULUTH";

/**
 * The bands every handhold shares.
 */
export const HANDHOLD_SHARED: Readonly<
  Partial<
    Record<AutoMovieArchetypeHandhold.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>
  >
> = {
  height: AutoMovieArchetypeBand.value(
    "m",
    70 * AutoMovieArchetypeUnits.INCH,
    noted(HANDHOLD_DULUTH, "the model takes the least"),
  ),
  diameter: AutoMovieArchetypeBand.metres(
    1.25 * AutoMovieArchetypeUnits.INCH,
    1.5 * AutoMovieArchetypeUnits.INCH,
    HANDHOLD_CFR,
  ),
};
