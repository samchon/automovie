import type { IAutoMovieHumanLegIdentity } from "@automovie/interface";

/*
 * One foot's given measures, or none.
 */
export type FootGiven =
  | Pick<
      IAutoMovieHumanLegIdentity,
      "footLength" | "footBreadth" | "ankleHeight"
    >
  | undefined;
