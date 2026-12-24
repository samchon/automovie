import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { KETTLEBELL_REFERENCE } from "./KETTLEBELL_REFERENCE";
import { KETTLEBELL_UNITS } from "./KETTLEBELL_UNITS";
import { declareKettlebell } from "./declareKettlebell";

/** Declare a kettlebell. */
export function createKettlebellArchetype(
  params: AutoMovieArchetypeKettlebell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKettlebell.Affordance,
  AutoMovieArchetypeKettlebell.Dimension
> {
  return declareKettlebell(withReference<AutoMovieArchetypeKettlebell.Dimension>({
    family: "kettlebell",
    units: KETTLEBELL_UNITS,
    seed,
    fixed: {
      height: params.height, diameter: params.diameter, mass: params.mass,
      window: params.window, handleDiameter: params.handleDiameter, base: params.base,
    },
    limits: {
      ...authoredLimits<AutoMovieArchetypeKettlebell.Dimension>(KETTLEBELL_UNITS, {
        height: "The handle stands over the floor.",
        handleDiameter: "A hand closes round the handle.",
        mass: "The kettlebell has a weight.",
        diameter: "The bell is round.",
        window: "A hand fits between the horns.",
      }),
      ...(params.base === undefined ? {} : {
        base: {
          ...authoredLimit<AutoMovieArchetypeKettlebell.Dimension>("m", "A flat foot narrower than the bell."),
          maximum: "diameter", open: "both",
        } as const,
      }),
    },
  }, KETTLEBELL_REFERENCE), params);
}
