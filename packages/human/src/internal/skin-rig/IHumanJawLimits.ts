import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

/** Measures of a head that say how far its jaw goes, millimetres. */
export interface IHumanJawLimits extends Pick<
  IAutoMovieHumanHeadIdentity,
  "mouthOpening" | "mandibularLaterotrusion" | "mandibularProtrusion" | "mandibularWidth"
> {}
