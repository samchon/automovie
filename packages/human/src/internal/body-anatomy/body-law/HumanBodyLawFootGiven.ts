import type { IAutoMovieHumanLegIdentity } from "@automovie/interface";

/**
 * One foot's given measures, or none.
 */
export type HumanBodyLawFootGiven =
  | Pick<
      IAutoMovieHumanLegIdentity,
      "footLength" | "footBreadth" | "ankleHeight"
    >
  | undefined;
