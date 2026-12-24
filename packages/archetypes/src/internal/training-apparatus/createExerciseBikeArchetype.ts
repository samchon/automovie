import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { EXERCISE_BIKE_BANDS } from "./EXERCISE_BIKE_BANDS";
import { EXERCISE_BIKE_FOOTPRINT } from "./EXERCISE_BIKE_FOOTPRINT";
import { EXERCISE_BIKE_UNITS } from "./EXERCISE_BIKE_UNITS";
import { declareExerciseBike } from "./declareExerciseBike";

/** Declare a stationary exercise bike (an indoor cycle). */
export function createExerciseBikeArchetype(
  params: AutoMovieArchetypeExerciseBike.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeExerciseBike.Affordance, Dimension> {
  const { location, id, flywheel, saddleSlide, barSlide, ...sizes } = params;
  const mass = statedOrPublished<Dimension>(
    EXERCISE_BIKE_BANDS,
    EXERCISE_BIKE_UNITS,
    sizes,
  );
  const pinned = [saddleSlide?.rise, barSlide?.rise, barSlide?.shift].some(
    (one) => one !== undefined,
  );
  const measured = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured ExerciseBike geometry.",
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
        ...(sizes.pin === undefined ? {} : { pin: "A pin is a round bar." }),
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
    laws: pinned && sizes.pin === undefined ? { pin: scaled(PIN_SHARE, quantity<Dimension>("tube")) } : {},
    // @todo A pin's lower end must stay in its post at every setting. It waits for
    // geometry to hold one part inside a hollow one: its relation reads solid carriers
    // only. The row about the crank arms holds over their whole turn, which has no ends
    // to read.
    constraints: [
      { terms: { hand: 2, handlebarWidth: -1 }, maximum: 0, reason: "Two grips fit on the handlebar." },
      { terms: { tube: 2, crankRadius: 2, stance: -1 }, maximum: 0, reason: "Crank arms must clear the frame." },
      { terms: { handlebarHeight: 1, bracket: -1 }, minimum: 0, reason: "The stem must support the bracket tube." },
      ...(flywheel === undefined ? [] : [
        { terms: { flywheelMass: 1, mass: -1 }, maximum: 0, reason: "The flywheel is a part of the bike's weight." },
      ]),
      ...(saddleSlide?.rise === undefined ? [] : [{
        terms: { saddleRise: 1, saddleHeight: -1, saddleThickness: 1, baseHeight: 1 }, maximum: 0,
        reason: "The saddle's pin stays in its post.",
      }]),
      ...(pinned ? [{ terms: { pin: 1, tube: -1 }, maximum: 0, reason: "A pin slides inside its post." }] : []),
      ...(barSlide?.rise === undefined ? [] : [{
        terms: { barRise: 1, handlebarHeight: -1, baseHeight: 1 }, maximum: 0,
        reason: "The handlebar's pin stays in its post.",
      }]),
    ],
    bands: mass.bands,
  }, EXERCISE_BIKE_FOOTPRINT), params);
}

type Dimension = AutoMovieArchetypeExerciseBike.Dimension;

/** Authored radius of a sliding pin whose author states none, in radii of its post. */
const PIN_SHARE: number = 0.8;
