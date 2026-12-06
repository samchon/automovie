import type { IAutoMovieVector3 } from "@automovie/interface";

/** The three coefficients of one direction's harmonic at a carried axis. */
export type IHarmonic = (x: IAutoMovieVector3) => [number, number, number];
