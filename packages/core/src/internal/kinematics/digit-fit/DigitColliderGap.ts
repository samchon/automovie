import type { IAutoMovieVector3 } from "@automovie/interface";

/** The gap to one phalanx between its ends. */
export type DigitColliderGap = (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
) => number;
