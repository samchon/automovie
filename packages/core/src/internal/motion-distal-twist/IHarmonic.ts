import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Harmonic } from "./Harmonic";

/** Read the first-order coefficients for a rotated vector. */
export type IHarmonic = (x: IAutoMovieVector3) => Harmonic;
