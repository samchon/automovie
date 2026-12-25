import type { IAutoMovieModelValue } from "@automovie/interface";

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
    Readonly<Partial<Record<AutoMovieArchetypeScenicContainer.Dimension, IAutoMovieModelValue>>>>
> = {
  coilBasket: {},
  woodenFishBasket: {},
  plankCoffer: {},
  moldedCrate: {
    width: AutoMovieArchetypeBand.value(
      "m",
      span,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      span,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    height: AutoMovieArchetypeBand.value(
      "m",
      height,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      mass,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
  },
  cargoPod: {},
};
