import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { kindsOf } from "../authored-measures/kindsOf";

/** Car catalogue families admitted by the public producer. */
export const CAR_RECIPE_KINDS: readonly AutoMovieArchetypeCar.Kind[] = kindsOf<AutoMovieArchetypeCar.Kind>(
  {
    sedan: true,
    hatchback: true,
    van: true,
    pickup: true,
  },
);
