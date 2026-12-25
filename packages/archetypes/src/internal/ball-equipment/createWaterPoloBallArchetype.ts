import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { WATER_POLO_BALL_BANDS } from "./WATER_POLO_BALL_BANDS";
import { WATER_POLO_BALL_UNITS } from "./WATER_POLO_BALL_UNITS";
import { WATER_POLO_BALL_WOMEN } from "./WATER_POLO_BALL_WOMEN";
import { declareWaterPoloBall } from "./declareWaterPoloBall";

/** Declare a water polo ball of either game's regulation size or its author's own. */
export function createWaterPoloBallArchetype(
  params: AutoMovieArchetypeWaterPoloBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWaterPoloBall.Affordance, Dimension> {
  const { circumference, mass, wall, sizes, game } = params;
  return declareWaterPoloBall(
    {
      family: "waterPoloBall",
      units: WATER_POLO_BALL_UNITS,
      seed,
      fixed: { circumference, mass, wall },
      laws: {
        diameter: {
          operator: "/",
          left: quantity<Dimension>("circumference"),
          right: Math.PI,
        },
      },
      limits: wall === undefined
        ? undefined
        : authoredLimits<Dimension>(WATER_POLO_BALL_UNITS, {
            wall: "A hollow ball has a wall.",
          }),
      choices: {
        sizes: specimenChoice<Dimension>(
          sizes,
          {},
          WATER_POLO_BALL_UNITS,
          undefined,
          {
            choices: {
              game: {
                value: sizes === "specimen" ? game : (game ?? "men"),
                options: {
                  men: { bands: WATER_POLO_BALL_BANDS },
                  women: { bands: WATER_POLO_BALL_WOMEN },
                },
              },
            },
            fixes: ["circumference", "mass"],
          },
        ),
      },
    },
    params,
  );
}

type Dimension = AutoMovieArchetypeWaterPoloBall.Dimension;
