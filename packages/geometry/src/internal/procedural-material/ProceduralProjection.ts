import type { IAutoMovieVector3 } from "@automovie/interface";

/** A position whose dot product must be formed before division by feature size. */
export type ProceduralProjection = (direction: IAutoMovieVector3) => number;
