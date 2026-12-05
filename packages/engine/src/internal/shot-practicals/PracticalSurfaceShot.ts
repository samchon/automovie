import { IAutoMovieShot } from "@automovie/interface";

/**
 * The shot clock and admitted tracks used by practical surface reads.
 */
export type PracticalSurfaceShot = Pick<
  IAutoMovieShot,
  "duration" | "practicalSurfaces"
>;
