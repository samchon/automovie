import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { EXERCISE_BIKE_BANDS } from "./EXERCISE_BIKE_BANDS";
import { EXERCISE_BIKE_UNITS } from "./EXERCISE_BIKE_UNITS";
import { declareExerciseBike } from "./declareExerciseBike";

/** Declare a stationary exercise bike (an indoor cycle). */
export function createExerciseBikeArchetype(
  params: AutoMovieArchetypeExerciseBike.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseBike.Affordance,
  AutoMovieArchetypeExerciseBike.Dimension
> {
  const measured = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured ExerciseBike geometry.",
  } as const;
  return declareExerciseBike({
    family: "exerciseBike",
    units: EXERCISE_BIKE_UNITS,
    seed,
    fixed: {
      saddleHeight: params.saddleHeight,
      handlebarHeight: params.handlebarHeight,
      handlebarWidth: params.handlebarWidth,
      saddleWidth: params.saddleWidth,
      crank: params.crank,
      bracket: params.bracket,
      reach: params.reach,
      setback: params.setback,
      stance: params.stance,
      grip: params.grip,
      hand: params.hand,
      pedalWidth: params.pedalWidth,
      pedalDepth: params.pedalDepth,
      pedalThickness: params.pedalThickness,
      saddleDepth: params.saddleDepth,
      saddleThickness: params.saddleThickness,
      baseHeight: params.baseHeight,
      tube: params.tube,
      crankRadius: params.crankRadius,
    },
    limits: {
      saddleHeight: measured,
      handlebarHeight: measured,
      handlebarWidth: measured,
      saddleWidth: measured,
      crank: measured,
      bracket: measured,
      reach: measured,
      setback: measured,
      stance: measured,
      grip: measured,
      hand: measured,
      pedalWidth: measured,
      pedalDepth: measured,
      pedalThickness: measured,
      saddleDepth: measured,
      saddleThickness: measured,
      baseHeight: measured,
      tube: measured,
      crankRadius: measured,
    },
    constraints: [
      { terms: { bracket: 1, crank: -1, pedalThickness: -1, baseHeight: -1 }, minimum: 0, reason: "A pedal must clear the base at bottom dead centre." },
      { terms: { hand: 2, handlebarWidth: -1 }, maximum: 0, reason: "Two grips fit on the handlebar." },
      { terms: { tube: 2, crankRadius: 2, stance: -1 }, maximum: 0, reason: "Crank arms must clear the frame." },
      { terms: { reach: 1, tube: 1 }, maximum: 0.6, reason: "The handlebar post stands on the base." },
      { terms: { setback: 1, tube: 1 }, maximum: 0.6, reason: "The saddle post stands on the base." },
      { terms: { saddleHeight: 1, saddleThickness: -1, baseHeight: -1 }, minimum: 0, reason: "The saddle is above the frame base." },
      { terms: { handlebarHeight: 1, bracket: -1 }, minimum: 0, reason: "The stem must support the bracket tube." },
    ],
    bands: EXERCISE_BIKE_BANDS,
  }, params);
}
