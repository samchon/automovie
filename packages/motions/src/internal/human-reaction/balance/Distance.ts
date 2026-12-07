import type { IAutoMovieVector3 } from "@automovie/interface";

/** Measure the distance in metres from the pressure point to the closest point of the sole's support outline. */
export type Distance = (pressure: IAutoMovieVector3) => number;
