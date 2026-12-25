import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { EXERCISE_BIKE_REFERENCE } from "./EXERCISE_BIKE_REFERENCE";
import { EXERCISE_BIKE_UNITS } from "./EXERCISE_BIKE_UNITS";
import { declareExerciseBike } from "./declareExerciseBike";

/** Declare a stationary exercise bike (an indoor cycle). */
export function createExerciseBikeArchetype(
  params: AutoMovieArchetypeExerciseBike.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeExerciseBike.Affordance, Dimension> {
  const { location, id, flywheel, saddleSlide, barSlide, ...sizes } = params;
  const pinned = [saddleSlide?.rise, barSlide?.rise, barSlide?.shift].some(
    (one) => one !== undefined,
  );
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
    limits: authoredLimits<Dimension>(EXERCISE_BIKE_UNITS, {
      length: "The base reaches along the bike.",
      width: "The base keeps the bike from falling sideways.",
      mass: "The bike has a weight.",
      saddleHeight: "The saddle stands over the floor.",
      saddleWidth: "The saddle has a width.",
      saddleDepth: "The saddle has a depth.",
      saddleThickness: "The saddle has a thickness.",
      handlebarHeight: "The handlebar stands over the floor.",
      handlebarWidth: "The handlebar reaches to both hands.",
      grip: "The hands close round the handlebar.",
      hand: "Each hand takes a length of the handlebar.",
      reach: "The handlebar stands ahead of the crank.",
      setback: "The saddle stands behind the crank.",
      bracket: "The crank turns over the floor.",
      crank: "A crank arm has a length.",
      crankRadius: "A crank arm is a round bar.",
      stance: "The two crank arms stand apart.",
      pedalWidth: "A pedal has a width.",
      pedalDepth: "A pedal has a depth.",
      pedalThickness: "A pedal has a thickness.",
      baseHeight: "The base has a height.",
      tube: "The frame is built of round tubes.",
      ...(pinned ? { pin: "A pin is a round bar." } : {}),
      ...(flywheel === undefined ? {} : {
        flywheelDiameter: "The flywheel is round.",
        flywheelThickness: "The flywheel has a thickness.",
        flywheelAhead: "The flywheel turns ahead of the crank.",
        flywheelRatio: "The flywheel turns the way the crank does.",
        flywheelMass: "The flywheel has a weight.",
        stay: "Two round stays hold the flywheel's axle.",
      }),
      ...(saddleSlide?.rise === undefined ? {} : { saddleRise: "The saddle's post rises." }),
      ...(saddleSlide?.shift === undefined ? {} : { saddleShift: "The saddle slides on its post." }),
      ...(barSlide?.rise === undefined ? {} : { barRise: "The handlebar's post rises." }),
      ...(barSlide?.shift === undefined ? {} : { barShift: "The handlebar slides on its post." }),
    }),
    laws: pinned ? { pin: scaled(PIN_SHARE, quantity<Dimension>("tube")) } : {},
    // A pin's lower end stays in its post at every setting, and the crank arms stay
    // clear over their whole turn, which has no ends to read.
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
  }, EXERCISE_BIKE_REFERENCE), params);
}

type Dimension = AutoMovieArchetypeExerciseBike.Dimension;

/** Estimated radius of a sliding pin whose author states none, in radii of its post. */
const PIN_SHARE: number = 0.8;
