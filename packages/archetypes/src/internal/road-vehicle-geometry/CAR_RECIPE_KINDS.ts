import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";

/** Car catalogue families admitted by the public producer. */
export const CAR_RECIPE_KINDS: readonly AutoMovieArchetypeCar.Kind[] = [
  "sedan",
  "hatchback",
  "van",
  "pickup",
];
