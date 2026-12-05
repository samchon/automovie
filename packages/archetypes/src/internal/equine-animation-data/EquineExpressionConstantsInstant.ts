import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/**
 * A named instant of a ride.
 */
export type EquineExpressionConstantsInstant = AutoMovieArchetypeRide.IRide<
  string,
  string
>["instants"][number];
