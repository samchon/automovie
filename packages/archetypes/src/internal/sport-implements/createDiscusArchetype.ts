import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { DISCUS_BANDS } from "./DISCUS_BANDS";
import { DISCUS_REFERENCE } from "./DISCUS_REFERENCE";
import { DISCUS_SHAPE } from "./DISCUS_SHAPE";
import { DISCUS_UNITS } from "./DISCUS_UNITS";
import { declareDiscus } from "./declareDiscus";

/** Declare a competition discus, the men's or the women's. */
export function createDiscusArchetype(
  params: AutoMovieArchetypeDiscus.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiscus.Affordance,
  Dimension
> {
  return declareDiscus(
    withReference<Dimension>(
      {
        family: "discus",
        units: DISCUS_UNITS,
        seed,
        fixed: params,
        bands: params.kind === undefined ? {} : DISCUS_BANDS[params.kind],
        limits: authoredLimits<Dimension>(DISCUS_UNITS, {
          diameter: "The discus is round.",
          thickness: "The discus has a thickness.",
          flat: "The middle is flat.",
          rim: "The rim is made of metal.",
          mass: "Weigh the discus.",
        }),
      },
      params.kind === undefined ? DISCUS_SHAPE : DISCUS_REFERENCE[params.kind],
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeDiscus.Dimension;
