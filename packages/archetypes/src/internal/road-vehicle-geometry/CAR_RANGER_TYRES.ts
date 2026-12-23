
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/**
 * The Ranger's tyres, by wheel option rather than drive: 255/70R17 on the
 * 17-inch wheels, 255/65R18 on the 18-inch (p. 2).
 */
export const CAR_RANGER_TYRES: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeCar.Tyre,
      Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>
    >
  >
> = {
  r17: {
    tyreWidth: 0.255,
    wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 255 * AutoMovieArchetypeUnits.MILLIMETRE * 70 / 100,
  },
  r18: {
    tyreWidth: 0.255,
    wheelDiameter: 18 * AutoMovieArchetypeUnits.INCH + 2 * 255 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
  },
};
