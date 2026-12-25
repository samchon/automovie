import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { difference } from "../authored-measures/difference";
import { noted } from "../authored-measures/noted";
import { quantity } from "../authored-measures/quantity";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { WATER_POLO_GOAL_BANDS } from "./WATER_POLO_GOAL_BANDS";
import { WATER_POLO_GOAL_BUILD } from "./WATER_POLO_GOAL_BUILD";
import { WATER_POLO_GOAL_RULES_SOURCE } from "./WATER_POLO_GOAL_RULES_SOURCE";
import { WATER_POLO_GOAL_UNITS } from "./WATER_POLO_GOAL_UNITS";
import { declareWaterPoloGoal } from "./declareWaterPoloGoal";

/** Declare a floating water polo goal. */
export function createWaterPoloGoalArchetype(
  params: AutoMovieArchetypeWaterPoloGoal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloGoal.Affordance,
  AutoMovieArchetypeWaterPoloGoal.Dimension
> {
  const { build, mesh, sizes, ...fixed } = params;
  return declareWaterPoloGoal(
    {
      family: "waterPoloGoal",
      units: WATER_POLO_GOAL_UNITS,
      seed,
      limits: {
        depth: {
          unit: "m",
          minimum: 0.3,
          maximum: null,
          required: true,
          source: noted(WATER_POLO_GOAL_RULES_SOURCE, "at least 0.30 m of clear pocket behind the mouth"),
        },
        mass: {
          unit: "kg",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Weigh the complete assembly in kilograms.",
        },
      },
      // The netting's slope from the crossbar's back down to the rear.
      laws:
        mesh === undefined
          ? undefined
          : {
              drop: difference(
                quantity("height"),
                build?.rear ?? WATER_POLO_GOAL_BUILD.rear,
              ),
              run: difference(quantity("depth"), quantity("bar")),
              slope: { type: "distance", offsets: ["drop", "run"] },
            },
      fixed,
      choices: {
        sizes: specimenChoice<AutoMovieArchetypeWaterPoloGoal.Dimension>(
          sizes,
          WATER_POLO_GOAL_BANDS,
          WATER_POLO_GOAL_UNITS,
        ),
      },
    },
    params,
  );
}
