import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";

/** NC State Extension's Plant Toolbox entry for the oxeye daisy. */
const NC_STATE: string =
  "NC State Extension Gardener Plant Toolbox, Leucanthemum vulgare (https://plants.ces.ncsu.edu/plants/leucanthemum-vulgare/common-name/oxeye-daisy/)";

/** The oxeye daisy's (Leucanthemum vulgare) published height, bloom and leaf bands. */
export const FLOWER_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeFlower.Dimension, IAutoMovieModelBand>>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.3048,
    0.9144,
    `${NC_STATE}: height 1 ft to 3 ft`,
  ),
  bloom: AutoMovieArchetypeBand.metres(
    0.0254,
    0.0508,
    `${NC_STATE}: a single bloom measures 1-2 inches in diameter`,
  ),
  leaf: AutoMovieArchetypeBand.metres(
    0.0762,
    0.1524,
    `${NC_STATE}: leaf length 3-6 inches`,
  ),
};
