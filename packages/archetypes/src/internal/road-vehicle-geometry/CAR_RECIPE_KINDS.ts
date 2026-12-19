import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/** Car catalogue families admitted by the public producer. */
export const CAR_RECIPE_KINDS: readonly AutoMovieArchetypeCar.Kind[] = [
  "sedan",
  "hatchback",
  "van",
  "pickup",
];
