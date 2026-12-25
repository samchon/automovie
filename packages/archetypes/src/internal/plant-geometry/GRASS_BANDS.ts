import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { noted } from "../authored-measures/noted";

/** NC State Extension's Plant Toolbox entry for little bluestem. */
const NC_STATE: IAutoMovieModelSource = {
  type: "web",
  title: "NC State Extension Gardener Plant Toolbox, Schizachyrium scoparium",
  address: "https://plants.ces.ncsu.edu/plants/schizachyrium-scoparium/",
};

/** Native Plant Trust's Go Botany entry for little bluestem. */
const GO_BOTANY: IAutoMovieModelSource = {
  type: "web",
  title: "Native Plant Trust, Go Botany, Schizachyrium scoparium",
  address: "https://gobotany.nativeplanttrust.org/species/schizachyrium/scoparium/",
};

/** A little bluestem (Schizachyrium scoparium) clump's sizes and mass. */
export const GRASS_BANDS: Readonly<
  Record<AutoMovieArchetypeGrass.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.6096,
    1.2192,
    noted(NC_STATE, "height 2 ft to 4 ft"),
  ),
  width: AutoMovieArchetypeBand.metres(
    0.4572,
    0.9144,
    noted(NC_STATE, "width 1 ft 6 in to 3 ft"),
  ),
  blade: AutoMovieArchetypeBand.metres(
    0.09,
    0.45,
    noted(GO_BOTANY, "leaf blade length 9-45 cm"),
  ),
  bladeWidth: AutoMovieArchetypeBand.metres(
    0.0015,
    0.009,
    noted(GO_BOTANY, "leaf blade width 1.5-9 mm"),
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.102,
    0.387,
    {
      type: "web",
      title: "Boe (2009), Crop Science",
      address: "https://doi.org/10.2135/cropsci2008.04.0208",
      reads: "aboveground biomass 102 to 387 g per plant across 16 little bluestem genotypes",
    },
  ),
};
