import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { IScenicContainerInputs } from "./IScenicContainerInputs";
import { SCENIC_CONTAINER_CRATE_SOURCE } from "./SCENIC_CONTAINER_CRATE_SOURCE";

const span = 13 * AutoMovieArchetypeUnits.INCH;
const height = 11 * AutoMovieArchetypeUnits.INCH;
const mass = 3.2 * AutoMovieArchetypeUnits.POUND;

/** Only the crate has documented dimensions and tare for a complete article. */
export const SCENIC_CONTAINER_BANDS = {
  coilBasket: {},
  woodenFishBasket: {},
  plankCoffer: {},
  moldedCrate: {
    width: AutoMovieArchetypeDraw.value(
      "m",
      span,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    depth: AutoMovieArchetypeDraw.value(
      "m",
      span,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    height: AutoMovieArchetypeDraw.value(
      "m",
      height,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
    mass: AutoMovieArchetypeDraw.value(
      "kg",
      mass,
      SCENIC_CONTAINER_CRATE_SOURCE,
    ),
  },
  cargoPod: {},
} satisfies Readonly<
  Record<IScenicContainerInputs.Kind,
    Readonly<Partial<Record<IScenicContainerInputs.Dimension, IAutoMovieModelValue>>>>
>;
