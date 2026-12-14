import type { IAutoMovieProjectileFlight } from "@automovie/interface";

/**
 * A launch's flight, or the refusal of it.
 */
export type IProjectileDragDepartureDragFlight =
  | { flight: IAutoMovieProjectileFlight }
  | { flight: undefined; refusal: unknown };
