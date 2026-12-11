import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A finding that prevents a route from fitting or reaching its destination. */
export type IAutoMovieRouteError = IAutoMovieErrorBase<
  "route",
  "cramped" | "lowHeadroom" | "offFloor" | "unavailable" | "unreachable"
>;
