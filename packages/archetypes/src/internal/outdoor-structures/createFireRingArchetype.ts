import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { FIRE_RING_BANDS } from "./FIRE_RING_BANDS";
import { FIRE_RING_UNITS } from "./FIRE_RING_UNITS";
import type { IFireRingChoices } from "./IFireRingChoices";
import { declareFireRing } from "./declareFireRing";

/** Declare a campground fire ring. */
export function createFireRingArchetype(
  params: AutoMovieArchetypeFireRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  AutoMovieArchetypeFireRing.Dimension
> {
  const { kind, id: _id, location: _location, ...fixed } = params;
  const draw: IAutoMovieModelDraw<
    AutoMovieArchetypeFireRing.Dimension,
    IFireRingChoices
  > = {
    family: "fireRing",
    units: FIRE_RING_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: { campground: { bands: FIRE_RING_BANDS.campground } },
      },
    },
  };
  return declareFireRing(draw, params);
}
