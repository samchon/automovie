import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { noted } from "../authored-measures/noted";

/** NC State Extension's Plant Toolbox entry for the oxeye daisy. */
const NC_STATE: IAutoMovieModelSource = {
  type: "web",
  title: "NC State Extension Gardener Plant Toolbox, Leucanthemum vulgare",
  address: "https://plants.ces.ncsu.edu/plants/leucanthemum-vulgare/common-name/oxeye-daisy/",
};

/** The oxeye daisy's (Leucanthemum vulgare) published height, bloom and leaf bands. */
export const FLOWER_BANDS: Readonly<
  Record<
    Extract<AutoMovieArchetypeFlower.Dimension, "height" | "bloom" | "leaf">,
    IAutoMovieModelBand
  >
> = {
  height: AutoMovieArchetypeBand.metres(
    AutoMovieArchetypeUnits.FOOT,
    3 * AutoMovieArchetypeUnits.FOOT,
    noted(NC_STATE, "height 1 ft to 3 ft"),
  ),
  bloom: AutoMovieArchetypeBand.metres(
    AutoMovieArchetypeUnits.INCH,
    2 * AutoMovieArchetypeUnits.INCH,
    noted(NC_STATE, "a single bloom measures 1-2 inches in diameter"),
  ),
  leaf: AutoMovieArchetypeBand.metres(
    3 * AutoMovieArchetypeUnits.INCH,
    6 * AutoMovieArchetypeUnits.INCH,
    noted(NC_STATE, "leaf length 3-6 inches"),
  ),
};
