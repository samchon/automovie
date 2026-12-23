import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { EXERCISE_BIKE_BANDS } from "./EXERCISE_BIKE_BANDS";
import { EXERCISE_BIKE_FOOTPRINT } from "./EXERCISE_BIKE_FOOTPRINT";
import { EXERCISE_BIKE_UNITS } from "./EXERCISE_BIKE_UNITS";
import { declareExerciseBike } from "./declareExerciseBike";

type Dimension = AutoMovieArchetypeExerciseBike.Dimension;

/** Declare a stationary exercise bike (an indoor cycle). */
export function createExerciseBikeArchetype(
  params: AutoMovieArchetypeExerciseBike.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeExerciseBike.Affordance, Dimension> {
  const { location, id, flywheel, saddleSlide, barSlide, ...sizes } = params;
  const mass = statedOrPublished<Dimension>(EXERCISE_BIKE_BANDS, EXERCISE_BIKE_UNITS, sizes);
  const measured = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured ExerciseBike geometry.",
  } as const;
  return declareExerciseBike(withReference<Dimension>({
    family: "exerciseBike",
    units: EXERCISE_BIKE_UNITS,
    seed,
    fixed: {
      ...sizes,
      flywheelDiameter: flywheel?.diameter, flywheelThickness: flywheel?.thickness,
      flywheelAhead: flywheel?.ahead, flywheelRatio: flywheel?.ratio,
      flywheelMass: flywheel?.mass, stay: flywheel?.stay,
      saddleRise: saddleSlide?.rise, saddleShift: saddleSlide?.shift,
      barRise: barSlide?.rise, barShift: barSlide?.shift,
    },
    limits: {
      ...mass.limits,
      ...authoredLimits<Dimension>(EXERCISE_BIKE_UNITS, {
        ...(flywheel === undefined ? {} : {
          flywheelDiameter: "The flywheel is round.",
          flywheelThickness: "The flywheel has a thickness.",
          flywheelAhead: "The flywheel turns ahead of the crank.",
          flywheelRatio: "The flywheel turns the way the crank does.",
          flywheelMass: "The flywheel is weighed.",
          stay: "Two round stays hold the flywheel's axle.",
        }),
        ...(saddleSlide?.rise === undefined ? {} : { saddleRise: "The saddle's post rises." }),
        ...(saddleSlide?.shift === undefined ? {} : { saddleShift: "The saddle slides on its post." }),
        ...(barSlide?.rise === undefined ? {} : { barRise: "The handlebar's post rises." }),
        ...(barSlide?.shift === undefined ? {} : { barShift: "The handlebar slides on its post." }),
      }),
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
    // @todo Waits for geometry's relation between parts: pedals, cranks, stays,
    // flywheel and posts kept apart, posts that stand on the base, pins that stay in
    // their posts. It replaces these inequalities, and it will also keep the
    // flywheel clear of the stem, which it may turn before or beyond.
    constraints: [
      { terms: { bracket: 1, crank: -1, pedalThickness: -1, baseHeight: -1 }, minimum: 0, reason: "A pedal must clear the base at bottom dead centre." },
      { terms: { hand: 2, handlebarWidth: -1 }, maximum: 0, reason: "Two grips fit on the handlebar." },
      { terms: { tube: 2, crankRadius: 2, stance: -1 }, maximum: 0, reason: "Crank arms must clear the frame." },
      { terms: { reach: 2, tube: 2, length: -1 }, maximum: 0, reason: "The handlebar post stands on the base." },
      { terms: { setback: 2, tube: 2, length: -1 }, maximum: 0, reason: "The saddle post stands on the base." },
      { terms: { saddleHeight: 1, saddleThickness: -1, baseHeight: -1 }, minimum: 0, reason: "The saddle is above the frame base." },
      { terms: { handlebarHeight: 1, bracket: -1 }, minimum: 0, reason: "The stem must support the bracket tube." },
      ...(flywheel === undefined ? [] : [
        { terms: { bracket: 1, flywheelDiameter: -0.5, baseHeight: -1 }, minimum: 0, reason: "The flywheel clears the base." },
        {
          terms: { flywheelThickness: 0.5, stay: 3, crankRadius: 1, stance: -0.5 }, maximum: 0,
          reason: "The stays pass between the flywheel and the crank arms.",
        },
        { terms: { flywheelMass: 1, mass: -1 }, maximum: 0, reason: "The flywheel is a part of the bike's weight." },
      ]),
      ...(saddleSlide?.rise === undefined ? [] : [{
        terms: { saddleRise: 1, saddleHeight: -1, saddleThickness: 1, baseHeight: 1 }, maximum: 0,
        reason: "The saddle's pin stays in its post.",
      }]),
      ...(saddleSlide?.shift === undefined ? [] : [
        { terms: { saddleShift: 2, saddleDepth: -1 }, maximum: 0, reason: "The saddle stays on its post." },
      ]),
      ...(barSlide?.rise === undefined ? [] : [{
        terms: { barRise: 1, handlebarHeight: -1, baseHeight: 1 }, maximum: 0,
        reason: "The handlebar's pin stays in its post.",
      }]),
    ],
    bands: mass.bands,
  }, EXERCISE_BIKE_FOOTPRINT), params);
}
