import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/**
 * Where the feet of a machine's rider rest: on a peg at either side, astride the body, or
 * on a floorboard behind a front shield, which the machine then has.
 */
export const MOTORCYCLE_FEET: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Kind, "pegs" | "board">
> = { motorcycle: "pegs", scooter: "board" };
