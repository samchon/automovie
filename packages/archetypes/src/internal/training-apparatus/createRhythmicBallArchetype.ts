import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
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
  const { bands, limits } = statedOrPublished<AutoMovieArchetypeRhythmicBall.Dimension>(
    RHYTHMIC_BALL_BANDS,
    RHYTHMIC_BALL_UNITS,
    params,
  );
  return declareRhythmicBall(
    {
      family: "rhythmicBall",
      units: RHYTHMIC_BALL_UNITS,
      seed,
      fixed: { diameter: params.diameter, mass: params.mass },
      limits: {
        ...limits,
        mass: {
          required: true,
          minimum: 0.4,
          maximum: null,
          unit: "kg",
          source: "World Gymnastics RG 4 minimum ball mass of 400 g.",
        },
      },
      bands,
    },
    params,
  );
}
