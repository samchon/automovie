import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/**
 * The Jazz's body, every grade's but the Crosstar's: 4089 x 1694 x 1526 mm on a
 * 2517 mm wheelbase.
 */
export const CAR_JAZZ_BODY: Readonly<
  Partial<Record<AutoMovieArchetypeCar.Dimension, number>>
> = {
  length: 4.089,
  width: 1.694,
  height: 1.526,
  wheelbase: 2.517,
};
