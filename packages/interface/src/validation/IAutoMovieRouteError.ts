import type { IAutoMovieError } from "./IAutoMovieError";

/** A finding that prevents a route from fitting or reaching its destination. */
export type IAutoMovieRouteError = IAutoMovieError<
  "route",
  "cramped" | "lowHeadroom" | "offFloor" | "unavailable" | "unreachable"
>;
