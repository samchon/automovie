import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRowingMachine } from "../../../../templates/gym/AutoMovieArchetypeRowingMachine";

/** Concept2's RowErg on each legs: its seat height, metres, and its mass, kilograms. */
export const ROWING_MACHINE_LEGS: Readonly<
  Record<AutoMovieArchetypeRowingMachine.Legs, Readonly<{ seatHeight: number; mass: number }>>
> = {
  standard: {
    seatHeight: 14 * AutoMovieArchetypeUnits.INCH,
    mass: 57 * AutoMovieArchetypeUnits.POUND,
  },
  tall: {
    seatHeight: 20 * AutoMovieArchetypeUnits.INCH,
    mass: 68 * AutoMovieArchetypeUnits.POUND,
  },
};
