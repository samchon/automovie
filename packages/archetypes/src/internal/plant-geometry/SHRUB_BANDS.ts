import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { noted } from "../authored-measures/noted";

/** NC State Extension's Plant Toolbox entry for common boxwood. */
const NC_STATE: IAutoMovieModelSource = {
  type: "web",
  title: "NC State Extension Gardener Plant Toolbox, Buxus sempervirens",
  address: "https://plants.ces.ncsu.edu/plants/buxus-sempervirens/",
};

/** A common boxwood's (Buxus sempervirens) height, width and mass. */
export const SHRUB_BANDS: Readonly<
  Record<AutoMovieArchetypeShrub.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    1.524,
    6.096,
    noted(NC_STATE, "height 5 ft to 20 ft"),
  ),
  width: AutoMovieArchetypeBand.metres(
    1.524,
    4.572,
    noted(NC_STATE, "width 5 ft to 15 ft"),
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.06,
    14.74,
    {
      type: "web",
      title: "De Cáceres et al. (2019), Annals of Forest Science 76:87",
      address: "https://doi.org/10.1007/s13595-019-0873-4",
      reads: "Table 5, dry aboveground biomass 0.06 to 14.74 kg in 50 common boxwoods",
    },
  ),
};
