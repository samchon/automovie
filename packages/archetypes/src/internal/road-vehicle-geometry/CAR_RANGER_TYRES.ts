import { AutoMovieCoreModelCompiler } from "@automovie/core";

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
    wheelDiameter: AutoMovieCoreModelCompiler.derive(
      AutoMovieArchetypeUnits.TYRE,
      { width: 255, aspect: 70, rim: 17 },
    ),
  },
  r18: {
    wheelDiameter: AutoMovieCoreModelCompiler.derive(
      AutoMovieArchetypeUnits.TYRE,
      { width: 255, aspect: 65, rim: 18 },
    ),
  },
};
