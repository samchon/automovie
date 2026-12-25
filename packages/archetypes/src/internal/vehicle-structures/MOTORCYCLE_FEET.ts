import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/** Where the feet of a machine's rider rest if its author does not say. */
export const MOTORCYCLE_FEET: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Kind, AutoMovieArchetypeMotorcycle.Feet>
> = { motorcycle: "pegs", scooter: "board" };
