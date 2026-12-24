import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";
import { SCENIC_CONTAINER_CRATE_SOURCE } from "./SCENIC_CONTAINER_CRATE_SOURCE";

const span = 13 * AutoMovieArchetypeUnits.INCH;
const height = 11 * AutoMovieArchetypeUnits.INCH;
const mass = 3.2 * AutoMovieArchetypeUnits.POUND;

/** Only the crate has documented dimensions and tare for a complete article. */
export const SCENIC_CONTAINER_BANDS: Readonly<
  Record<AutoMovieArchetypeScenicContainer.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeScenicContainer.Dimension, IAutoMovieModelBand>>>>
> = {
  coilBasket: {},
  woodenFishBasket: {},
  plankCoffer: {},
  moldedCrate: {
    width: AutoMovieArchetypeBand.metres(
      span,
      span,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      span,
      span,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    height: AutoMovieArchetypeBand.metres(
      height,
      height,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      mass,
      mass,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
  },
  cargoPod: {},
};
