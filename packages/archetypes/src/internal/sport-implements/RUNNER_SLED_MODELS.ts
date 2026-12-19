import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";

/** Each listed Flexible Flyer sled's length, width and height, metres, and its mass, kilograms. */
export const RUNNER_SLED_MODELS: Readonly<
  Record<
    AutoMovieArchetypeRunnerSled.Model,
    Readonly<Record<AutoMovieArchetypeRunnerSled.Dimension, number>>
  >
> = {
  flexibleFlyer54: {
    length: 54 * AutoMovieArchetypeUnits.INCH,
    width: 20.5 * AutoMovieArchetypeUnits.INCH,
    height: 6.5 * AutoMovieArchetypeUnits.INCH,
    mass: 13 * AutoMovieArchetypeUnits.POUND,
  },
  flexibleFlyer48: {
    length: 48 * AutoMovieArchetypeUnits.INCH,
    width: 20.5 * AutoMovieArchetypeUnits.INCH,
    height: 6.5 * AutoMovieArchetypeUnits.INCH,
    mass: 12 * AutoMovieArchetypeUnits.POUND,
  },
  flexibleFlyer60: {
    length: 60 * AutoMovieArchetypeUnits.INCH,
    width: 20.5 * AutoMovieArchetypeUnits.INCH,
    height: 6.5 * AutoMovieArchetypeUnits.INCH,
    mass: 14 * AutoMovieArchetypeUnits.POUND,
  },
};
