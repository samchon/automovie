import type { IAutoMovieVector3 } from "@automovie/interface";

/** A held point in world coordinates from its hand-local offset. */
export type CuffPointReader = (offset: IAutoMovieVector3) => IAutoMovieVector3;
