import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { RHYTHMIC_BALL_BANDS } from "./RHYTHMIC_BALL_BANDS";
import { RHYTHMIC_BALL_UNITS } from "./RHYTHMIC_BALL_UNITS";
import { declareRhythmicBall } from "./declareRhythmicBall";

/** Declare a competition ball for rhythmic gymnastics. */
export function createRhythmicBallArchetype(
  params: AutoMovieArchetypeRhythmicBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRhythmicBall.Affordance,
  AutoMovieArchetypeRhythmicBall.Dimension
> {
  return declareRhythmicBall(
    {
      family: "rhythmicBall",
      units: RHYTHMIC_BALL_UNITS,
      seed,
      fixed: { diameter: params.diameter, mass: params.mass },
      limits: {
        mass: {
          required: true,
          minimum: 0.4,
          maximum: null,
          unit: "kg",
          source: "World Gymnastics RG 4 minimum ball mass of 400 g.",
        },
      },
      bands: RHYTHMIC_BALL_BANDS,
    },
    params,
  );
}
