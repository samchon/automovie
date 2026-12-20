
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/**
 * The Transit Custom's tyres: 215/65 R16C on its standard wheels, 215/60 R17C
 * on its optional ones (p. 2).
 */
export const CAR_TRANSIT_TYRES: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeCar.Tyre,
      Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>
    >
  >
> = {
  r16c: {
    wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
  },
  r17c: {
    wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
  },
};
