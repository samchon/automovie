import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { SNOWBOARD_REFERENCE } from "./SNOWBOARD_REFERENCE";
import { SNOWBOARD_UNITS } from "./SNOWBOARD_UNITS";
import { declareSnowboard } from "./declareSnowboard";

/** Declare a snowboard. */
export function createSnowboardArchetype(
  params: AutoMovieArchetypeSnowboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSnowboard.Affordance,
  Dimension
> {
  return declareSnowboard(
    withReference<Dimension>(
      {
        family: "snowboard",
        units: SNOWBOARD_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(SNOWBOARD_UNITS, {
            mass: "Weigh the complete assembly in kilograms.",
            hip: "The board has a width before its nose and its tail.",
            tip: "The board has a width at its ends.",
            thickness: "The board has a thickness.",
            rise: "The ends turn up from the snow.",
            ...(params.flex === undefined ? {} : { flex: "The deck gives under its rider." }),
          }),
          opening: angleLimit(1, 180, "A strap swings open about its hinge."),
        },
        constraints: [
          // These rows keep the binding on the flat middle, since the deck's
          // hull bridges both turned-up ends.
          {
            terms: { length: 1, endLength: -2, stance: -1, padDepth: -1 },
            minimum: 0,
            reason: "Both bindings stand between the turned-up ends.",
          },
          {
            terms: { hip: 1, waist: -1 },
            minimum: 0,
            reason: "The board is no narrower at its hips than at its waist.",
          },
          {
            terms: { padDepth: 0.5, strapThickness: -1 },
            minimum: 0.01,
            reason: "A boot fits under the strap.",
          },
        ],
      },
      SNOWBOARD_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeSnowboard.Dimension;
