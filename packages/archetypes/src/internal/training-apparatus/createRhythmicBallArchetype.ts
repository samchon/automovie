import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { RHYTHMIC_BALL_BANDS } from "./RHYTHMIC_BALL_BANDS";
import { RHYTHMIC_BALL_UNITS } from "./RHYTHMIC_BALL_UNITS";
import { declareRhythmicBall } from "./declareRhythmicBall";

/** Draw and compile a competition ball for rhythmic gymnastics. */
export function createRhythmicBallArchetype(
  params: AutoMovieArchetypeRhythmicBall.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRhythmicBall.Affordance,
  AutoMovieArchetypeRhythmicBall.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "rhythmicBall",
    units: RHYTHMIC_BALL_UNITS,
    seed,
    fixed: params,
    bands: RHYTHMIC_BALL_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRhythmicBall(dimensions.value, params.id),
  );
}
