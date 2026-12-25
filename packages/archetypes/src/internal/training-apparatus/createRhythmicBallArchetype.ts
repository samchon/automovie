import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { RHYTHMIC_BALL_BANDS } from "./RHYTHMIC_BALL_BANDS";
import { RHYTHMIC_BALL_UNITS } from "./RHYTHMIC_BALL_UNITS";
import { declareRhythmicBall } from "./declareRhythmicBall";

/** Declare a ball for rhythmic gymnastics. */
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
      limits: authoredLimits(RHYTHMIC_BALL_UNITS, {
        diameter: "The ball has a diameter.",
        mass: "The ball has a mass.",
      }),
      bands: RHYTHMIC_BALL_BANDS,
    },
    params,
  );
}
