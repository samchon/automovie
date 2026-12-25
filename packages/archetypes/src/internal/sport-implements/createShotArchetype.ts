import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { SHOT_BANDS } from "./SHOT_BANDS";
import { SHOT_REFERENCE } from "./SHOT_REFERENCE";
import { SHOT_UNITS } from "./SHOT_UNITS";
import { declareShot } from "./declareShot";

/** Declare a competition shot, the men's or the women's. */
export function createShotArchetype(
  params: AutoMovieArchetypeShot.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShot.Affordance,
  AutoMovieArchetypeShot.Dimension
> {
  return declareShot(
    withReference<AutoMovieArchetypeShot.Dimension>(
      {
        family: "shot",
        units: SHOT_UNITS,
        seed,
        fixed: params,
        bands: params.kind === undefined ? {} : SHOT_BANDS[params.kind],
        limits: authoredLimits<AutoMovieArchetypeShot.Dimension>(SHOT_UNITS, {
          diameter: "The shot is a ball.",
          mass: "Weigh the shot.",
        }),
      },
      params.kind === undefined ? {} : SHOT_REFERENCE[params.kind],
    ),
    params,
  );
}
