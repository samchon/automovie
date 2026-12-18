import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * One DIN 6337 row in metres and kilograms, from the sheet's millimetres and
 * grams.
 *
 * @param length The length l1, millimetres.
 * @param knob The knob d5, millimetres.
 * @param arm The arm d6, millimetres.
 * @param hub The hub d3, millimetres.
 * @param bore The hub's length b along the bore, millimetres.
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
