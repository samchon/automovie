import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * One ball lever in metres and kilograms, from millimetres and grams.
 *
 * @param length The lever's length, millimetres.
 * @param knob The knob's diameter, millimetres.
 * @param arm The arm's diameter, millimetres.
 * @param hub The hub's diameter, millimetres.
 * @param bore The hub's length along the bore, millimetres.
 * @param grams The mass, grams.
 * @returns The lever's figures.
 */
export function controlLeverRow(
  length: number,
  knob: number,
  arm: number,
  hub: number,
  bore: number,
  grams: number,
): Readonly<Record<AutoMovieArchetypeControl.LeverDimension, number>> {
  return {
    length: length * AutoMovieArchetypeUnits.MILLIMETRE,
    knob: knob * AutoMovieArchetypeUnits.MILLIMETRE,
    arm: arm * AutoMovieArchetypeUnits.MILLIMETRE,
    hub: hub * AutoMovieArchetypeUnits.MILLIMETRE,
    bore: bore * AutoMovieArchetypeUnits.MILLIMETRE,
    mass: grams / 1000,
  };
}
