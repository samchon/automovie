import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/**
 * The Civic's body, every grade's: 4560 x 1802 x 1408 mm on a 2734 mm
 * wheelbase.
 */
export const CAR_CIVIC_BODY: Readonly<
  Partial<Record<AutoMovieArchetypeCar.Dimension, number>>
> = {
  length: 4.56,
  width: 1.802,
  height: 1.408,
  wheelbase: 2.734,
};
