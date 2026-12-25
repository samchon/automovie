import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/** A breadth that is taken over bones, with little fat between them and the tape. */
export type HumanBoneBreadth = keyof Pick<IAutoMovieHumanBodyMeasures,
  "biacromialBreadth" | "bicristalBreadth" | "elbowBreadth" | "wristBreadth" | "kneeBreadth" | "bimalleolarBreadth">;
